const { queryRef, executeQuery, validateArgsWithOptions, mutationRef, executeMutation, validateArgs } = require('firebase/data-connect');

const TicketPriority = {
  LOW: "LOW",
  NORMAL: "NORMAL",
  HIGH: "HIGH",
  URGENT: "URGENT",
}
exports.TicketPriority = TicketPriority;

const TicketStatus = {
  NEW: "NEW",
  ACCEPTED: "ACCEPTED",
  IN_PROGRESS: "IN_PROGRESS",
  WAITING_FOR_PARTS: "WAITING_FOR_PARTS",
  COMPLETED: "COMPLETED",
  CANCELLED: "CANCELLED",
}
exports.TicketStatus = TicketStatus;

const connectorConfig = {
  connector: 'service-tickets',
  service: 'pcmaker-service',
  location: 'europe-central2'
};
exports.connectorConfig = connectorConfig;

const createServiceTicketRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CreateServiceTicket', inputVars);
}
createServiceTicketRef.operationName = 'CreateServiceTicket';
exports.createServiceTicketRef = createServiceTicketRef;

exports.createServiceTicket = function createServiceTicket(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(createServiceTicketRef(dcInstance, inputVars));
}
;

const claimServiceTicketRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'ClaimServiceTicket', inputVars);
}
claimServiceTicketRef.operationName = 'ClaimServiceTicket';
exports.claimServiceTicketRef = claimServiceTicketRef;

exports.claimServiceTicket = function claimServiceTicket(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(claimServiceTicketRef(dcInstance, inputVars));
}
;

const changeServiceTicketStatusRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'ChangeServiceTicketStatus', inputVars);
}
changeServiceTicketStatusRef.operationName = 'ChangeServiceTicketStatus';
exports.changeServiceTicketStatusRef = changeServiceTicketStatusRef;

exports.changeServiceTicketStatus = function changeServiceTicketStatus(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(changeServiceTicketStatusRef(dcInstance, inputVars));
}
;

const cancelOwnServiceTicketRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'CancelOwnServiceTicket', inputVars);
}
cancelOwnServiceTicketRef.operationName = 'CancelOwnServiceTicket';
exports.cancelOwnServiceTicketRef = cancelOwnServiceTicketRef;

exports.cancelOwnServiceTicket = function cancelOwnServiceTicket(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(cancelOwnServiceTicketRef(dcInstance, inputVars));
}
;

const assignServiceTicketRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'AssignServiceTicket', inputVars);
}
assignServiceTicketRef.operationName = 'AssignServiceTicket';
exports.assignServiceTicketRef = assignServiceTicketRef;

exports.assignServiceTicket = function assignServiceTicket(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(assignServiceTicketRef(dcInstance, inputVars));
}
;

const updateServiceTicketCostsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return mutationRef(dcInstance, 'UpdateServiceTicketCosts', inputVars);
}
updateServiceTicketCostsRef.operationName = 'UpdateServiceTicketCosts';
exports.updateServiceTicketCostsRef = updateServiceTicketCostsRef;

exports.updateServiceTicketCosts = function updateServiceTicketCosts(dcOrVars, vars) {
  const { dc: dcInstance, vars: inputVars } = validateArgs(connectorConfig, dcOrVars, vars, true);
  return executeMutation(updateServiceTicketCostsRef(dcInstance, inputVars));
}
;

const listServiceTicketsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListServiceTickets', inputVars);
}
listServiceTicketsRef.operationName = 'ListServiceTickets';
exports.listServiceTicketsRef = listServiceTicketsRef;

exports.listServiceTickets = function listServiceTickets(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(listServiceTicketsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getServiceTicketByIdRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetServiceTicketById', inputVars);
}
getServiceTicketByIdRef.operationName = 'GetServiceTicketById';
exports.getServiceTicketByIdRef = getServiceTicketByIdRef;

exports.getServiceTicketById = function getServiceTicketById(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getServiceTicketByIdRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getCreatedServiceTicketRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetCreatedServiceTicket', inputVars);
}
getCreatedServiceTicketRef.operationName = 'GetCreatedServiceTicket';
exports.getCreatedServiceTicketRef = getCreatedServiceTicketRef;

exports.getCreatedServiceTicket = function getCreatedServiceTicket(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getCreatedServiceTicketRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listAvailableServiceTicketsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListAvailableServiceTickets', inputVars);
}
listAvailableServiceTicketsRef.operationName = 'ListAvailableServiceTickets';
exports.listAvailableServiceTicketsRef = listAvailableServiceTicketsRef;

exports.listAvailableServiceTickets = function listAvailableServiceTickets(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, false);
  return executeQuery(listAvailableServiceTicketsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listAssignedServiceTicketsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListAssignedServiceTickets', inputVars);
}
listAssignedServiceTicketsRef.operationName = 'ListAssignedServiceTickets';
exports.listAssignedServiceTicketsRef = listAssignedServiceTicketsRef;

exports.listAssignedServiceTickets = function listAssignedServiceTickets(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(listAssignedServiceTicketsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listAllServiceTicketsRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListAllServiceTickets', inputVars);
}
listAllServiceTicketsRef.operationName = 'ListAllServiceTickets';
exports.listAllServiceTicketsRef = listAllServiceTicketsRef;

exports.listAllServiceTickets = function listAllServiceTickets(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, false);
  return executeQuery(listAllServiceTicketsRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const listServiceStaffRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'ListServiceStaff', inputVars);
}
listServiceStaffRef.operationName = 'ListServiceStaff';
exports.listServiceStaffRef = listServiceStaffRef;

exports.listServiceStaff = function listServiceStaff(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, false);
  return executeQuery(listServiceStaffRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;

const getServiceStaffRef = (dcOrVars, vars) => {
  const { dc: dcInstance, vars: inputVars} = validateArgs(connectorConfig, dcOrVars, vars, true);
  dcInstance._useGeneratedSdk();
  return queryRef(dcInstance, 'GetServiceStaff', inputVars);
}
getServiceStaffRef.operationName = 'GetServiceStaff';
exports.getServiceStaffRef = getServiceStaffRef;

exports.getServiceStaff = function getServiceStaff(dcOrVars, varsOrOptions, options) {

  const { dc: dcInstance, vars: inputVars, options: inputOpts } = validateArgsWithOptions(connectorConfig, dcOrVars, varsOrOptions, options, true, true);
  return executeQuery(getServiceStaffRef(dcInstance, inputVars), inputOpts && { fetchPolicy: inputOpts.fetchPolicy });
}
;
