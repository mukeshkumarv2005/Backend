const Task = require('../models/Task');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { notifyTaskAssigned } = require('../services/notificationService');

exports.createTask = asyncHandler(async (req, res) => {
  const { title, description, project, workspace, assignee, priority, dueDate, labels } = req.body;
  const proj = await Project.findById(project);
  if (!proj) throw AppError.notFound('Project not found');
  const maxOrder = await Task.findOne({ project, status: 'todo' }).sort({ order: -1 }).select('order').lean();
  const task = await Task.create({
    title, description, project, workspace, assignee,
    reporter: req.user._id, priority, dueDate, labels,
    order: (maxOrder?.order || 0) + 1,
  });
  if (assignee) await notifyTaskAssigned(task, req.user._id);
  const populated = await Task.findById(task._id).populate('assignee', 'name avatar').populate('reporter', 'name avatar');
  res.status(201).json({ success: true, data: { task: populated } });
});

exports.getTasks = asyncHandler(async (req, res) => {
  const { project, workspace, status, assignee, priority, page = 1, limit = 50 } = req.query;
  const filter = {};
  if (project) filter.project = project;
  if (workspace) filter.workspace = workspace;
  if (status) filter.status = status;
  if (assignee) filter.assignee = assignee;
  if (priority) filter.priority = priority;
  const [tasks, total] = await Promise.all([
    Task.find(filter).populate('assignee', 'name avatar').populate('reporter', 'name avatar')
      .sort({ status: 1, order: 1 }).skip((page - 1) * limit).limit(parseInt(limit)).lean(),
    Task.countDocuments(filter),
  ]);
  res.json({ success: true, data: { tasks, total } });
});

exports.getTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).populate('assignee', 'name avatar email').populate('reporter', 'name avatar');
  if (!task) throw AppError.notFound('Task not found');
  res.json({ success: true, data: { task } });
});

exports.updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw AppError.notFound('Task not found');
  const allowed = ['title', 'description', 'assignee', 'priority', 'dueDate', 'labels', 'status'];
  allowed.forEach((f) => { if (req.body[f] !== undefined) task[f] = req.body[f]; });
  if (req.body.status === 'done' && !task.completedAt) task.completedAt = new Date();
  if (req.body.status && req.body.status !== 'done') task.completedAt = undefined;
  await task.save();
  if (req.body.assignee && req.body.assignee !== task.assignee?.toString()) await notifyTaskAssigned(task, req.user._id);
  const populated = await Task.findById(task._id).populate('assignee', 'name avatar').populate('reporter', 'name avatar');
  res.json({ success: true, data: { task: populated } });
});

exports.moveTask = asyncHandler(async (req, res) => {
  const { status, order } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) throw AppError.notFound('Task not found');
  task.status = status;
  if (order !== undefined) task.order = order;
  if (status === 'done') task.completedAt = new Date();
  else task.completedAt = undefined;
  await task.save();
  res.json({ success: true, data: { task } });
});

exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw AppError.notFound('Task not found');
  await task.deleteOne();
  res.json({ success: true, message: 'Task deleted' });
});
