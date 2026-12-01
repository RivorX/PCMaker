# Basic Usage

Always prioritize using a supported framework over using the generated SDK
directly. Supported frameworks simplify the developer experience and help ensure
best practices are followed.





## Advanced Usage
If a user is not using a supported framework, they can use the generated SDK directly.

Here's an example of how to use it with the first 5 operations:

```js
import { createServiceTicket, claimServiceTicket, changeServiceTicketStatus, cancelOwnServiceTicket, assignServiceTicket, updateServiceTicketCosts, listServiceTickets, getServiceTicketById, listAvailableServiceTickets, listAssignedServiceTickets } from '@pcmaker/tickets';


// Operation CreateServiceTicket:  For variables, look at type CreateServiceTicketVars in ../index.d.ts
const { data } = await CreateServiceTicket(dataConnect, createServiceTicketVars);

// Operation ClaimServiceTicket:  For variables, look at type ClaimServiceTicketVars in ../index.d.ts
const { data } = await ClaimServiceTicket(dataConnect, claimServiceTicketVars);

// Operation ChangeServiceTicketStatus:  For variables, look at type ChangeServiceTicketStatusVars in ../index.d.ts
const { data } = await ChangeServiceTicketStatus(dataConnect, changeServiceTicketStatusVars);

// Operation CancelOwnServiceTicket:  For variables, look at type CancelOwnServiceTicketVars in ../index.d.ts
const { data } = await CancelOwnServiceTicket(dataConnect, cancelOwnServiceTicketVars);

// Operation AssignServiceTicket:  For variables, look at type AssignServiceTicketVars in ../index.d.ts
const { data } = await AssignServiceTicket(dataConnect, assignServiceTicketVars);

// Operation UpdateServiceTicketCosts:  For variables, look at type UpdateServiceTicketCostsVars in ../index.d.ts
const { data } = await UpdateServiceTicketCosts(dataConnect, updateServiceTicketCostsVars);

// Operation ListServiceTickets:  For variables, look at type ListServiceTicketsVars in ../index.d.ts
const { data } = await ListServiceTickets(dataConnect, listServiceTicketsVars);

// Operation GetServiceTicketById:  For variables, look at type GetServiceTicketByIdVars in ../index.d.ts
const { data } = await GetServiceTicketById(dataConnect, getServiceTicketByIdVars);

// Operation ListAvailableServiceTickets:  For variables, look at type ListAvailableServiceTicketsVars in ../index.d.ts
const { data } = await ListAvailableServiceTickets(dataConnect, listAvailableServiceTicketsVars);

// Operation ListAssignedServiceTickets:  For variables, look at type ListAssignedServiceTicketsVars in ../index.d.ts
const { data } = await ListAssignedServiceTickets(dataConnect, listAssignedServiceTicketsVars);


```