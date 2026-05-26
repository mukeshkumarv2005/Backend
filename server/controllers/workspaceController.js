const Workspace = require('../models/Workspace');
const User = require('../models/User');
const Project = require('../models/Project');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

exports.createWorkspace = asyncHandler(async (req, res) => {
  const { name, description, settings } = req.body;
  const workspace = await Workspace.create({
    name, description, owner: req.user._id,
    members: [{ user: req.user._id, role: 'owner' }], settings,
  });
  await User.findByIdAndUpdate(req.user._id, { $push: { workspaces: workspace._id } });
  await Project.create({ name: 'General', workspace: workspace._id, lead: req.user._id, members: [req.user._id] });
  const populated = await Workspace.findById(workspace._id).populate('members.user', 'name email avatar');
  res.status(201).json({ success: true, data: { workspace: populated } });
});

exports.getWorkspaces = asyncHandler(async (req, res) => {
  const workspaces = await Workspace.find({ 'members.user': req.user._id })
    .populate('members.user', 'name email avatar status').sort({ updatedAt: -1 }).lean();
  res.json({ success: true, data: { workspaces } });
});

exports.getWorkspace = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id).populate('members.user', 'name email avatar status');
  if (!workspace) throw AppError.notFound('Workspace not found');
  const isMember = workspace.members.some((m) => m.user._id.toString() === req.user._id.toString());
  if (!isMember) throw AppError.forbidden('Not a member of this workspace');
  const projects = await Project.find({ workspace: workspace._id }).populate('lead', 'name avatar').lean();
  res.json({ success: true, data: { workspace, projects } });
});

exports.updateWorkspace = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id);
  if (!workspace) throw AppError.notFound('Workspace not found');
  const me = workspace.members.find((m) => m.user.toString() === req.user._id.toString());
  if (!me || !['owner', 'admin'].includes(me.role)) throw AppError.forbidden('Admin access required');
  ['name', 'description', 'settings'].forEach((f) => { if (req.body[f] !== undefined) workspace[f] = req.body[f]; });
  await workspace.save();
  res.json({ success: true, data: { workspace } });
});

exports.inviteMember = asyncHandler(async (req, res) => {
  const { email, role = 'member' } = req.body;
  const workspace = await Workspace.findById(req.params.id);
  if (!workspace) throw AppError.notFound('Workspace not found');
  const invitee = await User.findOne({ email });
  if (!invitee) throw AppError.notFound('No user found with this email');
  if (workspace.members.some((m) => m.user.toString() === invitee._id.toString())) throw AppError.conflict('Already a member');
  workspace.members.push({ user: invitee._id, role });
  await workspace.save();
  await User.findByIdAndUpdate(invitee._id, { $addToSet: { workspaces: workspace._id } });
  res.json({ success: true, message: 'Member invited' });
});

exports.removeMember = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findById(req.params.id);
  if (!workspace) throw AppError.notFound('Workspace not found');
  if (workspace.owner.toString() === req.params.memberId) throw AppError.badRequest('Cannot remove owner');
  workspace.members = workspace.members.filter((m) => m.user.toString() !== req.params.memberId);
  await workspace.save();
  await User.findByIdAndUpdate(req.params.memberId, { $pull: { workspaces: workspace._id } });
  res.json({ success: true, message: 'Member removed' });
});

exports.joinByInviteCode = asyncHandler(async (req, res) => {
  const workspace = await Workspace.findOne({ inviteCode: req.params.code });
  if (!workspace) throw AppError.notFound('Invalid invite code');
  if (workspace.members.some((m) => m.user.toString() === req.user._id.toString())) throw AppError.conflict('Already a member');
  workspace.members.push({ user: req.user._id, role: 'member' });
  await workspace.save();
  await User.findByIdAndUpdate(req.user._id, { $addToSet: { workspaces: workspace._id } });
  res.json({ success: true, data: { workspace } });
});
