# Generated TypeScript README
This README will guide you through the process of using the generated JavaScript SDK package for the connector `default`. It will also provide examples on how to use your generated SDK to call your Data Connect queries and mutations.

***NOTE:** This README is generated alongside the generated SDK. If you make changes to this file, they will be overwritten when the SDK is regenerated.*

# Table of Contents
- [**Overview**](#generated-javascript-readme)
- [**Accessing the connector**](#accessing-the-connector)
  - [*Connecting to the local Emulator*](#connecting-to-the-local-emulator)
- [**Queries**](#queries)
  - [*ListComponents*](#listcomponents)
  - [*GetComponentById*](#getcomponentbyid)
  - [*ListServiceTypes*](#listservicetypes)
  - [*ListServiceTickets*](#listservicetickets)
  - [*GetServiceTicketById*](#getserviceticketbyid)
  - [*ListAvailableServiceTickets*](#listavailableservicetickets)
  - [*ListAssignedServiceTickets*](#listassignedservicetickets)
  - [*ListPublicConfigurations*](#listpublicconfigurations)
  - [*GetUserByEmail*](#getuserbyemail)
  - [*ListAllServiceTickets*](#listallservicetickets)
  - [*ListServiceStaff*](#listservicestaff)
  - [*GetServiceStaff*](#getservicestaff)
- [**Mutations**](#mutations)
  - [*CreateUser*](#createuser)
  - [*CreateServiceTicket*](#createserviceticket)
  - [*ClaimServiceTicket*](#claimserviceticket)
  - [*ChangeServiceTicketStatus*](#changeserviceticketstatus)
  - [*CancelOwnServiceTicket*](#cancelownserviceticket)
  - [*AssignServiceTicket*](#assignserviceticket)
  - [*UpdateServiceTicketCosts*](#updateserviceticketcosts)
  - [*AddTicketComment*](#addticketcomment)
  - [*CreatePcConfiguration*](#createpcconfiguration)
  - [*AddConfigurationComponent*](#addconfigurationcomponent)

# Accessing the connector
A connector is a collection of Queries and Mutations. One SDK is generated for each connector - this SDK is generated for the connector `default`. You can find more information about connectors in the [Data Connect documentation](https://firebase.google.com/docs/data-connect#how-does).

You can use this generated SDK by importing from the package `@pcmaker/dataconnect` as shown below. Both CommonJS and ESM imports are supported.

You can also follow the instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#set-client).

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@pcmaker/dataconnect';

const dataConnect = getDataConnect(connectorConfig);
```

## Connecting to the local Emulator
By default, the connector will connect to the production service.

To connect to the emulator, you can use the following code.
You can also follow the emulator instructions from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#instrument-clients).

```typescript
import { connectDataConnectEmulator, getDataConnect } from 'firebase/data-connect';
import { connectorConfig } from '@pcmaker/dataconnect';

const dataConnect = getDataConnect(connectorConfig);
connectDataConnectEmulator(dataConnect, 'localhost', 9399);
```

After it's initialized, you can call your Data Connect [queries](#queries) and [mutations](#mutations) from your generated SDK.

# Queries

There are two ways to execute a Data Connect Query using the generated Web SDK:
- Using a Query Reference function, which returns a `QueryRef`
  - The `QueryRef` can be used as an argument to `executeQuery()`, which will execute the Query and return a `QueryPromise`
- Using an action shortcut function, which returns a `QueryPromise`
  - Calling the action shortcut function will execute the Query and return a `QueryPromise`

The following is true for both the action shortcut function and the `QueryRef` function:
- The `QueryPromise` returned will resolve to the result of the Query once it has finished executing
- If the Query accepts arguments, both the action shortcut function and the `QueryRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Query
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `default` connector's generated functions to execute each query. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-queries).

## ListComponents
You can execute the `ListComponents` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listComponents(vars?: ListComponentsVariables, options?: ExecuteQueryOptions): QueryPromise<ListComponentsData, ListComponentsVariables>;

interface ListComponentsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars?: ListComponentsVariables): QueryRef<ListComponentsData, ListComponentsVariables>;
}
export const listComponentsRef: ListComponentsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listComponents(dc: DataConnect, vars?: ListComponentsVariables, options?: ExecuteQueryOptions): QueryPromise<ListComponentsData, ListComponentsVariables>;

interface ListComponentsRef {
  ...
  (dc: DataConnect, vars?: ListComponentsVariables): QueryRef<ListComponentsData, ListComponentsVariables>;
}
export const listComponentsRef: ListComponentsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listComponentsRef:
```typescript
const name = listComponentsRef.operationName;
console.log(name);
```

### Variables
The `ListComponents` query has an optional argument of type `ListComponentsVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ListComponentsVariables {
  type?: string | null;
}
```
### Return Type
Recall that executing the `ListComponents` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListComponentsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListComponentsData {
  components: ({
    id: UUIDString;
    name: string;
    manufacturer?: string | null;
    model?: string | null;
    componentType: string;
    description?: string | null;
    price?: number | null;
    performanceScore?: number | null;
    productUrl?: string | null;
    specifications: ({
      id: UUIDString;
      specificationName: string;
      specificationValue: string;
    } & ComponentSpecification_Key)[];
  } & Component_Key)[];
}
```
### Using `ListComponents`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listComponents, ListComponentsVariables } from '@pcmaker/dataconnect';

// The `ListComponents` query has an optional argument of type `ListComponentsVariables`:
const listComponentsVars: ListComponentsVariables = {
  type: ..., // optional
};

// Call the `listComponents()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listComponents(listComponentsVars);
// Variables can be defined inline as well.
const { data } = await listComponents({ type: ..., });
// Since all variables are optional for this query, you can omit the `ListComponentsVariables` argument.
const { data } = await listComponents();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listComponents(dataConnect, listComponentsVars);

console.log(data.components);

// Or, you can use the `Promise` API.
listComponents(listComponentsVars).then((response) => {
  const data = response.data;
  console.log(data.components);
});
```

### Using `ListComponents`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listComponentsRef, ListComponentsVariables } from '@pcmaker/dataconnect';

// The `ListComponents` query has an optional argument of type `ListComponentsVariables`:
const listComponentsVars: ListComponentsVariables = {
  type: ..., // optional
};

// Call the `listComponentsRef()` function to get a reference to the query.
const ref = listComponentsRef(listComponentsVars);
// Variables can be defined inline as well.
const ref = listComponentsRef({ type: ..., });
// Since all variables are optional for this query, you can omit the `ListComponentsVariables` argument.
const ref = listComponentsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listComponentsRef(dataConnect, listComponentsVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.components);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.components);
});
```

## GetComponentById
You can execute the `GetComponentById` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getComponentById(vars: GetComponentByIdVariables, options?: ExecuteQueryOptions): QueryPromise<GetComponentByIdData, GetComponentByIdVariables>;

interface GetComponentByIdRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetComponentByIdVariables): QueryRef<GetComponentByIdData, GetComponentByIdVariables>;
}
export const getComponentByIdRef: GetComponentByIdRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getComponentById(dc: DataConnect, vars: GetComponentByIdVariables, options?: ExecuteQueryOptions): QueryPromise<GetComponentByIdData, GetComponentByIdVariables>;

interface GetComponentByIdRef {
  ...
  (dc: DataConnect, vars: GetComponentByIdVariables): QueryRef<GetComponentByIdData, GetComponentByIdVariables>;
}
export const getComponentByIdRef: GetComponentByIdRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getComponentByIdRef:
```typescript
const name = getComponentByIdRef.operationName;
console.log(name);
```

### Variables
The `GetComponentById` query requires an argument of type `GetComponentByIdVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetComponentByIdVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetComponentById` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetComponentByIdData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetComponentByIdData {
  component?: {
    id: UUIDString;
    name: string;
    manufacturer?: string | null;
    model?: string | null;
    componentType: string;
    description?: string | null;
    price?: number | null;
    performanceScore?: number | null;
    productUrl?: string | null;
    specifications: ({
      id: UUIDString;
      specificationName: string;
      specificationValue: string;
    } & ComponentSpecification_Key)[];
  } & Component_Key;
}
```
### Using `GetComponentById`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getComponentById, GetComponentByIdVariables } from '@pcmaker/dataconnect';

// The `GetComponentById` query requires an argument of type `GetComponentByIdVariables`:
const getComponentByIdVars: GetComponentByIdVariables = {
  id: ..., 
};

// Call the `getComponentById()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getComponentById(getComponentByIdVars);
// Variables can be defined inline as well.
const { data } = await getComponentById({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getComponentById(dataConnect, getComponentByIdVars);

console.log(data.component);

// Or, you can use the `Promise` API.
getComponentById(getComponentByIdVars).then((response) => {
  const data = response.data;
  console.log(data.component);
});
```

### Using `GetComponentById`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getComponentByIdRef, GetComponentByIdVariables } from '@pcmaker/dataconnect';

// The `GetComponentById` query requires an argument of type `GetComponentByIdVariables`:
const getComponentByIdVars: GetComponentByIdVariables = {
  id: ..., 
};

// Call the `getComponentByIdRef()` function to get a reference to the query.
const ref = getComponentByIdRef(getComponentByIdVars);
// Variables can be defined inline as well.
const ref = getComponentByIdRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getComponentByIdRef(dataConnect, getComponentByIdVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.component);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.component);
});
```

## ListServiceTypes
You can execute the `ListServiceTypes` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listServiceTypes(options?: ExecuteQueryOptions): QueryPromise<ListServiceTypesData, undefined>;

interface ListServiceTypesRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListServiceTypesData, undefined>;
}
export const listServiceTypesRef: ListServiceTypesRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listServiceTypes(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListServiceTypesData, undefined>;

interface ListServiceTypesRef {
  ...
  (dc: DataConnect): QueryRef<ListServiceTypesData, undefined>;
}
export const listServiceTypesRef: ListServiceTypesRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listServiceTypesRef:
```typescript
const name = listServiceTypesRef.operationName;
console.log(name);
```

### Variables
The `ListServiceTypes` query has no variables.
### Return Type
Recall that executing the `ListServiceTypes` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListServiceTypesData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListServiceTypesData {
  serviceTypes: ({
    id: UUIDString;
    name: string;
    description?: string | null;
    basePrice: number;
    completionDate?: DateString | null;
  } & ServiceType_Key)[];
}
```
### Using `ListServiceTypes`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listServiceTypes } from '@pcmaker/dataconnect';


// Call the `listServiceTypes()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listServiceTypes();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listServiceTypes(dataConnect);

console.log(data.serviceTypes);

// Or, you can use the `Promise` API.
listServiceTypes().then((response) => {
  const data = response.data;
  console.log(data.serviceTypes);
});
```

### Using `ListServiceTypes`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listServiceTypesRef } from '@pcmaker/dataconnect';


// Call the `listServiceTypesRef()` function to get a reference to the query.
const ref = listServiceTypesRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listServiceTypesRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.serviceTypes);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.serviceTypes);
});
```

## ListServiceTickets
You can execute the `ListServiceTickets` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listServiceTickets(vars: ListServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListServiceTicketsData, ListServiceTicketsVariables>;

interface ListServiceTicketsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: ListServiceTicketsVariables): QueryRef<ListServiceTicketsData, ListServiceTicketsVariables>;
}
export const listServiceTicketsRef: ListServiceTicketsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listServiceTickets(dc: DataConnect, vars: ListServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListServiceTicketsData, ListServiceTicketsVariables>;

interface ListServiceTicketsRef {
  ...
  (dc: DataConnect, vars: ListServiceTicketsVariables): QueryRef<ListServiceTicketsData, ListServiceTicketsVariables>;
}
export const listServiceTicketsRef: ListServiceTicketsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listServiceTicketsRef:
```typescript
const name = listServiceTicketsRef.operationName;
console.log(name);
```

### Variables
The `ListServiceTickets` query requires an argument of type `ListServiceTicketsVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ListServiceTicketsVariables {
  statuses?: TicketStatus[] | null;
  number?: string | null;
  clientId: UUIDString;
  limit?: number;
  offset?: number;
}
```
### Return Type
Recall that executing the `ListServiceTickets` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListServiceTicketsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListServiceTicketsData {
  serviceTickets: ({
    id: UUIDString;
    clientId: UUIDString;
    serviceType: {
      name: string;
    };
    ticketNumber: string;
    title: string;
    description: string;
    deviceName?: string | null;
    deviceSerialNumber?: string | null;
    priority: TicketPriority;
    status: TicketStatus;
    estimatedCost?: number | null;
    finalCost?: number | null;
    createdAt: TimestampString;
  } & ServiceTicket_Key)[];
}
```
### Using `ListServiceTickets`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listServiceTickets, ListServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListServiceTickets` query requires an argument of type `ListServiceTicketsVariables`:
const listServiceTicketsVars: ListServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  clientId: ...,
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listServiceTickets()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listServiceTickets(listServiceTicketsVars);
// Variables can be defined inline as well.
const { data } = await listServiceTickets({ statuses: ..., number: ..., clientId: ..., limit: ..., offset: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listServiceTickets(dataConnect, listServiceTicketsVars);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
listServiceTickets(listServiceTicketsVars).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

### Using `ListServiceTickets`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listServiceTicketsRef, ListServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListServiceTickets` query requires an argument of type `ListServiceTicketsVariables`:
const listServiceTicketsVars: ListServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  clientId: ...,
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listServiceTicketsRef()` function to get a reference to the query.
const ref = listServiceTicketsRef(listServiceTicketsVars);
// Variables can be defined inline as well.
const ref = listServiceTicketsRef({ statuses: ..., number: ..., clientId: ..., limit: ..., offset: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listServiceTicketsRef(dataConnect, listServiceTicketsVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

## GetServiceTicketById
You can execute the `GetServiceTicketById` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getServiceTicketById(vars: GetServiceTicketByIdVariables, options?: ExecuteQueryOptions): QueryPromise<GetServiceTicketByIdData, GetServiceTicketByIdVariables>;

interface GetServiceTicketByIdRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetServiceTicketByIdVariables): QueryRef<GetServiceTicketByIdData, GetServiceTicketByIdVariables>;
}
export const getServiceTicketByIdRef: GetServiceTicketByIdRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getServiceTicketById(dc: DataConnect, vars: GetServiceTicketByIdVariables, options?: ExecuteQueryOptions): QueryPromise<GetServiceTicketByIdData, GetServiceTicketByIdVariables>;

interface GetServiceTicketByIdRef {
  ...
  (dc: DataConnect, vars: GetServiceTicketByIdVariables): QueryRef<GetServiceTicketByIdData, GetServiceTicketByIdVariables>;
}
export const getServiceTicketByIdRef: GetServiceTicketByIdRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getServiceTicketByIdRef:
```typescript
const name = getServiceTicketByIdRef.operationName;
console.log(name);
```

### Variables
The `GetServiceTicketById` query requires an argument of type `GetServiceTicketByIdVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetServiceTicketByIdVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetServiceTicketById` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetServiceTicketByIdData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetServiceTicketByIdData {
  serviceTicket?: {
    id: UUIDString;
    clientId: UUIDString;
    technicianId?: UUIDString | null;
    technician?: {
      firstName: string;
      lastName: string;
    };
    serviceType: {
      name: string;
    };
    ticketNumber: string;
    title: string;
    description: string;
    deviceName?: string | null;
    deviceSerialNumber?: string | null;
    priority: TicketPriority;
    status: TicketStatus;
    estimatedCost?: number | null;
    finalCost?: number | null;
    createdAt: TimestampString;
    updatedAt?: TimestampString | null;
    completedAt?: TimestampString | null;
    history: ({
      id: UUIDString;
      oldStatus?: TicketStatus | null;
      newStatus: TicketStatus;
      comment?: string | null;
      changedAt: TimestampString;
      changedBy: {
        firstName: string;
        lastName: string;
      };
    } & TicketStatusHistory_Key)[];
  } & ServiceTicket_Key;
}
```
### Using `GetServiceTicketById`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getServiceTicketById, GetServiceTicketByIdVariables } from '@pcmaker/dataconnect';

// The `GetServiceTicketById` query requires an argument of type `GetServiceTicketByIdVariables`:
const getServiceTicketByIdVars: GetServiceTicketByIdVariables = {
  id: ..., 
};

// Call the `getServiceTicketById()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getServiceTicketById(getServiceTicketByIdVars);
// Variables can be defined inline as well.
const { data } = await getServiceTicketById({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getServiceTicketById(dataConnect, getServiceTicketByIdVars);

console.log(data.serviceTicket);

// Or, you can use the `Promise` API.
getServiceTicketById(getServiceTicketByIdVars).then((response) => {
  const data = response.data;
  console.log(data.serviceTicket);
});
```

### Using `GetServiceTicketById`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getServiceTicketByIdRef, GetServiceTicketByIdVariables } from '@pcmaker/dataconnect';

// The `GetServiceTicketById` query requires an argument of type `GetServiceTicketByIdVariables`:
const getServiceTicketByIdVars: GetServiceTicketByIdVariables = {
  id: ..., 
};

// Call the `getServiceTicketByIdRef()` function to get a reference to the query.
const ref = getServiceTicketByIdRef(getServiceTicketByIdVars);
// Variables can be defined inline as well.
const ref = getServiceTicketByIdRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getServiceTicketByIdRef(dataConnect, getServiceTicketByIdVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.serviceTicket);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.serviceTicket);
});
```

## ListAvailableServiceTickets
You can execute the `ListAvailableServiceTickets` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listAvailableServiceTickets(vars?: ListAvailableServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListAvailableServiceTicketsData, ListAvailableServiceTicketsVariables>;

interface ListAvailableServiceTicketsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars?: ListAvailableServiceTicketsVariables): QueryRef<ListAvailableServiceTicketsData, ListAvailableServiceTicketsVariables>;
}
export const listAvailableServiceTicketsRef: ListAvailableServiceTicketsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listAvailableServiceTickets(dc: DataConnect, vars?: ListAvailableServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListAvailableServiceTicketsData, ListAvailableServiceTicketsVariables>;

interface ListAvailableServiceTicketsRef {
  ...
  (dc: DataConnect, vars?: ListAvailableServiceTicketsVariables): QueryRef<ListAvailableServiceTicketsData, ListAvailableServiceTicketsVariables>;
}
export const listAvailableServiceTicketsRef: ListAvailableServiceTicketsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listAvailableServiceTicketsRef:
```typescript
const name = listAvailableServiceTicketsRef.operationName;
console.log(name);
```

### Variables
The `ListAvailableServiceTickets` query has an optional argument of type `ListAvailableServiceTicketsVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ListAvailableServiceTicketsVariables {
  statuses?: TicketStatus[] | null;
  number?: string | null;
  limit?: number;
  offset?: number;
}
```
### Return Type
Recall that executing the `ListAvailableServiceTickets` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListAvailableServiceTicketsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListAvailableServiceTicketsData {
  serviceTickets: ({
    id: UUIDString;
    technicianId?: UUIDString | null;
    ticketNumber: string;
    title: string;
    deviceName?: string | null;
    priority: TicketPriority;
    status: TicketStatus;
    createdAt: TimestampString;
    serviceType: {
      name: string;
    };
  } & ServiceTicket_Key)[];
}
```
### Using `ListAvailableServiceTickets`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listAvailableServiceTickets, ListAvailableServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListAvailableServiceTickets` query has an optional argument of type `ListAvailableServiceTicketsVariables`:
const listAvailableServiceTicketsVars: ListAvailableServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listAvailableServiceTickets()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listAvailableServiceTickets(listAvailableServiceTicketsVars);
// Variables can be defined inline as well.
const { data } = await listAvailableServiceTickets({ statuses: ..., number: ..., limit: ..., offset: ..., });
// Since all variables are optional for this query, you can omit the `ListAvailableServiceTicketsVariables` argument.
const { data } = await listAvailableServiceTickets();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listAvailableServiceTickets(dataConnect, listAvailableServiceTicketsVars);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
listAvailableServiceTickets(listAvailableServiceTicketsVars).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

### Using `ListAvailableServiceTickets`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listAvailableServiceTicketsRef, ListAvailableServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListAvailableServiceTickets` query has an optional argument of type `ListAvailableServiceTicketsVariables`:
const listAvailableServiceTicketsVars: ListAvailableServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listAvailableServiceTicketsRef()` function to get a reference to the query.
const ref = listAvailableServiceTicketsRef(listAvailableServiceTicketsVars);
// Variables can be defined inline as well.
const ref = listAvailableServiceTicketsRef({ statuses: ..., number: ..., limit: ..., offset: ..., });
// Since all variables are optional for this query, you can omit the `ListAvailableServiceTicketsVariables` argument.
const ref = listAvailableServiceTicketsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listAvailableServiceTicketsRef(dataConnect, listAvailableServiceTicketsVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

## ListAssignedServiceTickets
You can execute the `ListAssignedServiceTickets` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listAssignedServiceTickets(vars: ListAssignedServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListAssignedServiceTicketsData, ListAssignedServiceTicketsVariables>;

interface ListAssignedServiceTicketsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: ListAssignedServiceTicketsVariables): QueryRef<ListAssignedServiceTicketsData, ListAssignedServiceTicketsVariables>;
}
export const listAssignedServiceTicketsRef: ListAssignedServiceTicketsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listAssignedServiceTickets(dc: DataConnect, vars: ListAssignedServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListAssignedServiceTicketsData, ListAssignedServiceTicketsVariables>;

interface ListAssignedServiceTicketsRef {
  ...
  (dc: DataConnect, vars: ListAssignedServiceTicketsVariables): QueryRef<ListAssignedServiceTicketsData, ListAssignedServiceTicketsVariables>;
}
export const listAssignedServiceTicketsRef: ListAssignedServiceTicketsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listAssignedServiceTicketsRef:
```typescript
const name = listAssignedServiceTicketsRef.operationName;
console.log(name);
```

### Variables
The `ListAssignedServiceTickets` query requires an argument of type `ListAssignedServiceTicketsVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ListAssignedServiceTicketsVariables {
  statuses?: TicketStatus[] | null;
  number?: string | null;
  technicianId: UUIDString;
  limit?: number;
  offset?: number;
}
```
### Return Type
Recall that executing the `ListAssignedServiceTickets` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListAssignedServiceTicketsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListAssignedServiceTicketsData {
  serviceTickets: ({
    id: UUIDString;
    technicianId?: UUIDString | null;
    ticketNumber: string;
    title: string;
    deviceName?: string | null;
    priority: TicketPriority;
    status: TicketStatus;
    createdAt: TimestampString;
    serviceType: {
      name: string;
    };
  } & ServiceTicket_Key)[];
}
```
### Using `ListAssignedServiceTickets`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listAssignedServiceTickets, ListAssignedServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListAssignedServiceTickets` query requires an argument of type `ListAssignedServiceTicketsVariables`:
const listAssignedServiceTicketsVars: ListAssignedServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  technicianId: ...,
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listAssignedServiceTickets()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listAssignedServiceTickets(listAssignedServiceTicketsVars);
// Variables can be defined inline as well.
const { data } = await listAssignedServiceTickets({ statuses: ..., number: ..., technicianId: ..., limit: ..., offset: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listAssignedServiceTickets(dataConnect, listAssignedServiceTicketsVars);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
listAssignedServiceTickets(listAssignedServiceTicketsVars).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

### Using `ListAssignedServiceTickets`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listAssignedServiceTicketsRef, ListAssignedServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListAssignedServiceTickets` query requires an argument of type `ListAssignedServiceTicketsVariables`:
const listAssignedServiceTicketsVars: ListAssignedServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  technicianId: ...,
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listAssignedServiceTicketsRef()` function to get a reference to the query.
const ref = listAssignedServiceTicketsRef(listAssignedServiceTicketsVars);
// Variables can be defined inline as well.
const ref = listAssignedServiceTicketsRef({ statuses: ..., number: ..., technicianId: ..., limit: ..., offset: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listAssignedServiceTicketsRef(dataConnect, listAssignedServiceTicketsVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

## ListPublicConfigurations
You can execute the `ListPublicConfigurations` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listPublicConfigurations(options?: ExecuteQueryOptions): QueryPromise<ListPublicConfigurationsData, undefined>;

interface ListPublicConfigurationsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (): QueryRef<ListPublicConfigurationsData, undefined>;
}
export const listPublicConfigurationsRef: ListPublicConfigurationsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listPublicConfigurations(dc: DataConnect, options?: ExecuteQueryOptions): QueryPromise<ListPublicConfigurationsData, undefined>;

interface ListPublicConfigurationsRef {
  ...
  (dc: DataConnect): QueryRef<ListPublicConfigurationsData, undefined>;
}
export const listPublicConfigurationsRef: ListPublicConfigurationsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listPublicConfigurationsRef:
```typescript
const name = listPublicConfigurationsRef.operationName;
console.log(name);
```

### Variables
The `ListPublicConfigurations` query has no variables.
### Return Type
Recall that executing the `ListPublicConfigurations` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListPublicConfigurationsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListPublicConfigurationsData {
  pcConfigurations: ({
    id: UUIDString;
    name: string;
    description?: string | null;
    totalPrice: number;
    estimatedPerformance?: number | null;
    createdAt: TimestampString;
  } & PcConfiguration_Key)[];
}
```
### Using `ListPublicConfigurations`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listPublicConfigurations } from '@pcmaker/dataconnect';


// Call the `listPublicConfigurations()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listPublicConfigurations();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listPublicConfigurations(dataConnect);

console.log(data.pcConfigurations);

// Or, you can use the `Promise` API.
listPublicConfigurations().then((response) => {
  const data = response.data;
  console.log(data.pcConfigurations);
});
```

### Using `ListPublicConfigurations`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listPublicConfigurationsRef } from '@pcmaker/dataconnect';


// Call the `listPublicConfigurationsRef()` function to get a reference to the query.
const ref = listPublicConfigurationsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listPublicConfigurationsRef(dataConnect);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.pcConfigurations);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.pcConfigurations);
});
```

## GetUserByEmail
You can execute the `GetUserByEmail` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getUserByEmail(vars: GetUserByEmailVariables, options?: ExecuteQueryOptions): QueryPromise<GetUserByEmailData, GetUserByEmailVariables>;

interface GetUserByEmailRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetUserByEmailVariables): QueryRef<GetUserByEmailData, GetUserByEmailVariables>;
}
export const getUserByEmailRef: GetUserByEmailRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getUserByEmail(dc: DataConnect, vars: GetUserByEmailVariables, options?: ExecuteQueryOptions): QueryPromise<GetUserByEmailData, GetUserByEmailVariables>;

interface GetUserByEmailRef {
  ...
  (dc: DataConnect, vars: GetUserByEmailVariables): QueryRef<GetUserByEmailData, GetUserByEmailVariables>;
}
export const getUserByEmailRef: GetUserByEmailRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getUserByEmailRef:
```typescript
const name = getUserByEmailRef.operationName;
console.log(name);
```

### Variables
The `GetUserByEmail` query requires an argument of type `GetUserByEmailVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetUserByEmailVariables {
  email: string;
}
```
### Return Type
Recall that executing the `GetUserByEmail` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetUserByEmailData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetUserByEmailData {
  users: ({
    id: UUIDString;
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    role: UserRole;
    isActive: boolean;
  } & User_Key)[];
}
```
### Using `GetUserByEmail`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getUserByEmail, GetUserByEmailVariables } from '@pcmaker/dataconnect';

// The `GetUserByEmail` query requires an argument of type `GetUserByEmailVariables`:
const getUserByEmailVars: GetUserByEmailVariables = {
  email: ..., 
};

// Call the `getUserByEmail()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getUserByEmail(getUserByEmailVars);
// Variables can be defined inline as well.
const { data } = await getUserByEmail({ email: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getUserByEmail(dataConnect, getUserByEmailVars);

console.log(data.users);

// Or, you can use the `Promise` API.
getUserByEmail(getUserByEmailVars).then((response) => {
  const data = response.data;
  console.log(data.users);
});
```

### Using `GetUserByEmail`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getUserByEmailRef, GetUserByEmailVariables } from '@pcmaker/dataconnect';

// The `GetUserByEmail` query requires an argument of type `GetUserByEmailVariables`:
const getUserByEmailVars: GetUserByEmailVariables = {
  email: ..., 
};

// Call the `getUserByEmailRef()` function to get a reference to the query.
const ref = getUserByEmailRef(getUserByEmailVars);
// Variables can be defined inline as well.
const ref = getUserByEmailRef({ email: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getUserByEmailRef(dataConnect, getUserByEmailVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.users);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.users);
});
```

## ListAllServiceTickets
You can execute the `ListAllServiceTickets` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listAllServiceTickets(vars?: ListAllServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListAllServiceTicketsData, ListAllServiceTicketsVariables>;

interface ListAllServiceTicketsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars?: ListAllServiceTicketsVariables): QueryRef<ListAllServiceTicketsData, ListAllServiceTicketsVariables>;
}
export const listAllServiceTicketsRef: ListAllServiceTicketsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listAllServiceTickets(dc: DataConnect, vars?: ListAllServiceTicketsVariables, options?: ExecuteQueryOptions): QueryPromise<ListAllServiceTicketsData, ListAllServiceTicketsVariables>;

interface ListAllServiceTicketsRef {
  ...
  (dc: DataConnect, vars?: ListAllServiceTicketsVariables): QueryRef<ListAllServiceTicketsData, ListAllServiceTicketsVariables>;
}
export const listAllServiceTicketsRef: ListAllServiceTicketsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listAllServiceTicketsRef:
```typescript
const name = listAllServiceTicketsRef.operationName;
console.log(name);
```

### Variables
The `ListAllServiceTickets` query has an optional argument of type `ListAllServiceTicketsVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ListAllServiceTicketsVariables {
  statuses?: TicketStatus[] | null;
  number?: string | null;
  limit?: number;
  offset?: number;
}
```
### Return Type
Recall that executing the `ListAllServiceTickets` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListAllServiceTicketsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListAllServiceTicketsData {
  serviceTickets: ({
    id: UUIDString;
    ticketNumber: string;
    title: string;
    deviceName?: string | null;
    priority: TicketPriority;
    status: TicketStatus;
    createdAt: TimestampString;
    serviceType: {
      name: string;
    };
    technician?: {
      firstName: string;
      lastName: string;
    };
  } & ServiceTicket_Key)[];
}
```
### Using `ListAllServiceTickets`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listAllServiceTickets, ListAllServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListAllServiceTickets` query has an optional argument of type `ListAllServiceTicketsVariables`:
const listAllServiceTicketsVars: ListAllServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listAllServiceTickets()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listAllServiceTickets(listAllServiceTicketsVars);
// Variables can be defined inline as well.
const { data } = await listAllServiceTickets({ statuses: ..., number: ..., limit: ..., offset: ..., });
// Since all variables are optional for this query, you can omit the `ListAllServiceTicketsVariables` argument.
const { data } = await listAllServiceTickets();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listAllServiceTickets(dataConnect, listAllServiceTicketsVars);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
listAllServiceTickets(listAllServiceTicketsVars).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

### Using `ListAllServiceTickets`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listAllServiceTicketsRef, ListAllServiceTicketsVariables } from '@pcmaker/dataconnect';

// The `ListAllServiceTickets` query has an optional argument of type `ListAllServiceTicketsVariables`:
const listAllServiceTicketsVars: ListAllServiceTicketsVariables = {
  statuses: ..., // optional
  number: ..., // optional
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listAllServiceTicketsRef()` function to get a reference to the query.
const ref = listAllServiceTicketsRef(listAllServiceTicketsVars);
// Variables can be defined inline as well.
const ref = listAllServiceTicketsRef({ statuses: ..., number: ..., limit: ..., offset: ..., });
// Since all variables are optional for this query, you can omit the `ListAllServiceTicketsVariables` argument.
const ref = listAllServiceTicketsRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listAllServiceTicketsRef(dataConnect, listAllServiceTicketsVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.serviceTickets);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.serviceTickets);
});
```

## ListServiceStaff
You can execute the `ListServiceStaff` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
listServiceStaff(vars?: ListServiceStaffVariables, options?: ExecuteQueryOptions): QueryPromise<ListServiceStaffData, ListServiceStaffVariables>;

interface ListServiceStaffRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars?: ListServiceStaffVariables): QueryRef<ListServiceStaffData, ListServiceStaffVariables>;
}
export const listServiceStaffRef: ListServiceStaffRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
listServiceStaff(dc: DataConnect, vars?: ListServiceStaffVariables, options?: ExecuteQueryOptions): QueryPromise<ListServiceStaffData, ListServiceStaffVariables>;

interface ListServiceStaffRef {
  ...
  (dc: DataConnect, vars?: ListServiceStaffVariables): QueryRef<ListServiceStaffData, ListServiceStaffVariables>;
}
export const listServiceStaffRef: ListServiceStaffRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the listServiceStaffRef:
```typescript
const name = listServiceStaffRef.operationName;
console.log(name);
```

### Variables
The `ListServiceStaff` query has an optional argument of type `ListServiceStaffVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ListServiceStaffVariables {
  limit?: number;
  offset?: number;
}
```
### Return Type
Recall that executing the `ListServiceStaff` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ListServiceStaffData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ListServiceStaffData {
  users: ({
    id: UUIDString;
    firstName: string;
    lastName: string;
    email: string;
  } & User_Key)[];
}
```
### Using `ListServiceStaff`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, listServiceStaff, ListServiceStaffVariables } from '@pcmaker/dataconnect';

// The `ListServiceStaff` query has an optional argument of type `ListServiceStaffVariables`:
const listServiceStaffVars: ListServiceStaffVariables = {
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listServiceStaff()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await listServiceStaff(listServiceStaffVars);
// Variables can be defined inline as well.
const { data } = await listServiceStaff({ limit: ..., offset: ..., });
// Since all variables are optional for this query, you can omit the `ListServiceStaffVariables` argument.
const { data } = await listServiceStaff();

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await listServiceStaff(dataConnect, listServiceStaffVars);

console.log(data.users);

// Or, you can use the `Promise` API.
listServiceStaff(listServiceStaffVars).then((response) => {
  const data = response.data;
  console.log(data.users);
});
```

### Using `ListServiceStaff`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, listServiceStaffRef, ListServiceStaffVariables } from '@pcmaker/dataconnect';

// The `ListServiceStaff` query has an optional argument of type `ListServiceStaffVariables`:
const listServiceStaffVars: ListServiceStaffVariables = {
  limit: ..., // optional
  offset: ..., // optional
};

// Call the `listServiceStaffRef()` function to get a reference to the query.
const ref = listServiceStaffRef(listServiceStaffVars);
// Variables can be defined inline as well.
const ref = listServiceStaffRef({ limit: ..., offset: ..., });
// Since all variables are optional for this query, you can omit the `ListServiceStaffVariables` argument.
const ref = listServiceStaffRef();

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = listServiceStaffRef(dataConnect, listServiceStaffVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.users);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.users);
});
```

## GetServiceStaff
You can execute the `GetServiceStaff` query using the following action shortcut function, or by calling `executeQuery()` after calling the following `QueryRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
getServiceStaff(vars: GetServiceStaffVariables, options?: ExecuteQueryOptions): QueryPromise<GetServiceStaffData, GetServiceStaffVariables>;

interface GetServiceStaffRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: GetServiceStaffVariables): QueryRef<GetServiceStaffData, GetServiceStaffVariables>;
}
export const getServiceStaffRef: GetServiceStaffRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `QueryRef` function.
```typescript
getServiceStaff(dc: DataConnect, vars: GetServiceStaffVariables, options?: ExecuteQueryOptions): QueryPromise<GetServiceStaffData, GetServiceStaffVariables>;

interface GetServiceStaffRef {
  ...
  (dc: DataConnect, vars: GetServiceStaffVariables): QueryRef<GetServiceStaffData, GetServiceStaffVariables>;
}
export const getServiceStaffRef: GetServiceStaffRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the getServiceStaffRef:
```typescript
const name = getServiceStaffRef.operationName;
console.log(name);
```

### Variables
The `GetServiceStaff` query requires an argument of type `GetServiceStaffVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface GetServiceStaffVariables {
  id: UUIDString;
}
```
### Return Type
Recall that executing the `GetServiceStaff` query returns a `QueryPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `GetServiceStaffData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface GetServiceStaffData {
  users: ({
    id: UUIDString;
    firstName: string;
    lastName: string;
  } & User_Key)[];
}
```
### Using `GetServiceStaff`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, getServiceStaff, GetServiceStaffVariables } from '@pcmaker/dataconnect';

// The `GetServiceStaff` query requires an argument of type `GetServiceStaffVariables`:
const getServiceStaffVars: GetServiceStaffVariables = {
  id: ...,
};

// Call the `getServiceStaff()` function to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await getServiceStaff(getServiceStaffVars);
// Variables can be defined inline as well.
const { data } = await getServiceStaff({ id: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await getServiceStaff(dataConnect, getServiceStaffVars);

console.log(data.users);

// Or, you can use the `Promise` API.
getServiceStaff(getServiceStaffVars).then((response) => {
  const data = response.data;
  console.log(data.users);
});
```

### Using `GetServiceStaff`'s `QueryRef` function

```typescript
import { getDataConnect, executeQuery } from 'firebase/data-connect';
import { connectorConfig, getServiceStaffRef, GetServiceStaffVariables } from '@pcmaker/dataconnect';

// The `GetServiceStaff` query requires an argument of type `GetServiceStaffVariables`:
const getServiceStaffVars: GetServiceStaffVariables = {
  id: ...,
};

// Call the `getServiceStaffRef()` function to get a reference to the query.
const ref = getServiceStaffRef(getServiceStaffVars);
// Variables can be defined inline as well.
const ref = getServiceStaffRef({ id: ..., });

// You can also pass in a `DataConnect` instance to the `QueryRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = getServiceStaffRef(dataConnect, getServiceStaffVars);

// Call `executeQuery()` on the reference to execute the query.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeQuery(ref);

console.log(data.users);

// Or, you can use the `Promise` API.
executeQuery(ref).then((response) => {
  const data = response.data;
  console.log(data.users);
});
```

# Mutations

There are two ways to execute a Data Connect Mutation using the generated Web SDK:
- Using a Mutation Reference function, which returns a `MutationRef`
  - The `MutationRef` can be used as an argument to `executeMutation()`, which will execute the Mutation and return a `MutationPromise`
- Using an action shortcut function, which returns a `MutationPromise`
  - Calling the action shortcut function will execute the Mutation and return a `MutationPromise`

The following is true for both the action shortcut function and the `MutationRef` function:
- The `MutationPromise` returned will resolve to the result of the Mutation once it has finished executing
- If the Mutation accepts arguments, both the action shortcut function and the `MutationRef` function accept a single argument: an object that contains all the required variables (and the optional variables) for the Mutation
- Both functions can be called with or without passing in a `DataConnect` instance as an argument. If no `DataConnect` argument is passed in, then the generated SDK will call `getDataConnect(connectorConfig)` behind the scenes for you.

Below are examples of how to use the `default` connector's generated functions to execute each mutation. You can also follow the examples from the [Data Connect documentation](https://firebase.google.com/docs/data-connect/web-sdk#using-mutations).

## CreateUser
You can execute the `CreateUser` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createUser(vars: CreateUserVariables): MutationPromise<CreateUserData, CreateUserVariables>;

interface CreateUserRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateUserVariables): MutationRef<CreateUserData, CreateUserVariables>;
}
export const createUserRef: CreateUserRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createUser(dc: DataConnect, vars: CreateUserVariables): MutationPromise<CreateUserData, CreateUserVariables>;

interface CreateUserRef {
  ...
  (dc: DataConnect, vars: CreateUserVariables): MutationRef<CreateUserData, CreateUserVariables>;
}
export const createUserRef: CreateUserRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createUserRef:
```typescript
const name = createUserRef.operationName;
console.log(name);
```

### Variables
The `CreateUser` mutation requires an argument of type `CreateUserVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateUserVariables {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string | null;
}
```
### Return Type
Recall that executing the `CreateUser` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateUserData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateUserData {
  user_insert: User_Key;
}
```
### Using `CreateUser`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createUser, CreateUserVariables } from '@pcmaker/dataconnect';

// The `CreateUser` mutation requires an argument of type `CreateUserVariables`:
const createUserVars: CreateUserVariables = {
  firstName: ...,
  lastName: ...,
  email: ...,
  password: ...,
  phone: ..., // optional
};

// Call the `createUser()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createUser(createUserVars);
// Variables can be defined inline as well.
const { data } = await createUser({ firstName: ..., lastName: ..., email: ..., password: ..., phone: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createUser(dataConnect, createUserVars);

console.log(data.user_insert);

// Or, you can use the `Promise` API.
createUser(createUserVars).then((response) => {
  const data = response.data;
  console.log(data.user_insert);
});
```

### Using `CreateUser`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createUserRef, CreateUserVariables } from '@pcmaker/dataconnect';

// The `CreateUser` mutation requires an argument of type `CreateUserVariables`:
const createUserVars: CreateUserVariables = {
  firstName: ...,
  lastName: ...,
  email: ...,
  password: ...,
  phone: ..., // optional
};

// Call the `createUserRef()` function to get a reference to the mutation.
const ref = createUserRef(createUserVars);
// Variables can be defined inline as well.
const ref = createUserRef({ firstName: ..., lastName: ..., email: ..., password: ..., phone: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createUserRef(dataConnect, createUserVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.user_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.user_insert);
});
```

## CreateServiceTicket
You can execute the `CreateServiceTicket` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createServiceTicket(vars: CreateServiceTicketVariables): MutationPromise<CreateServiceTicketData, CreateServiceTicketVariables>;

interface CreateServiceTicketRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreateServiceTicketVariables): MutationRef<CreateServiceTicketData, CreateServiceTicketVariables>;
}
export const createServiceTicketRef: CreateServiceTicketRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createServiceTicket(dc: DataConnect, vars: CreateServiceTicketVariables): MutationPromise<CreateServiceTicketData, CreateServiceTicketVariables>;

interface CreateServiceTicketRef {
  ...
  (dc: DataConnect, vars: CreateServiceTicketVariables): MutationRef<CreateServiceTicketData, CreateServiceTicketVariables>;
}
export const createServiceTicketRef: CreateServiceTicketRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createServiceTicketRef:
```typescript
const name = createServiceTicketRef.operationName;
console.log(name);
```

### Variables
The `CreateServiceTicket` mutation requires an argument of type `CreateServiceTicketVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreateServiceTicketVariables {
  ticketNumber: string;
  clientId: UUIDString;
  serviceTypeId: UUIDString;
  title: string;
  description: string;
  deviceName?: string | null;
  deviceSerialNumber?: string | null;
  priority?: TicketPriority | null;
}
```
### Return Type
Recall that executing the `CreateServiceTicket` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreateServiceTicketData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreateServiceTicketData {
  serviceTicket_insert: ServiceTicket_Key;
}
```
### Using `CreateServiceTicket`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createServiceTicket, CreateServiceTicketVariables } from '@pcmaker/dataconnect';

// The `CreateServiceTicket` mutation requires an argument of type `CreateServiceTicketVariables`:
const createServiceTicketVars: CreateServiceTicketVariables = {
  ticketNumber: ...,
  clientId: ...,
  serviceTypeId: ...,
  title: ...,
  description: ...,
  deviceName: ..., // optional
  deviceSerialNumber: ..., // optional
  priority: ..., // optional
};

// Call the `createServiceTicket()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createServiceTicket(createServiceTicketVars);
// Variables can be defined inline as well.
const { data } = await createServiceTicket({ ticketNumber: ..., clientId: ..., serviceTypeId: ..., title: ..., description: ..., deviceName: ..., deviceSerialNumber: ..., priority: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createServiceTicket(dataConnect, createServiceTicketVars);

console.log(data.serviceTicket_insert);

// Or, you can use the `Promise` API.
createServiceTicket(createServiceTicketVars).then((response) => {
  const data = response.data;
  console.log(data.serviceTicket_insert);
});
```

### Using `CreateServiceTicket`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createServiceTicketRef, CreateServiceTicketVariables } from '@pcmaker/dataconnect';

// The `CreateServiceTicket` mutation requires an argument of type `CreateServiceTicketVariables`:
const createServiceTicketVars: CreateServiceTicketVariables = {
  ticketNumber: ...,
  clientId: ...,
  serviceTypeId: ...,
  title: ...,
  description: ...,
  deviceName: ..., // optional
  deviceSerialNumber: ..., // optional
  priority: ..., // optional
};

// Call the `createServiceTicketRef()` function to get a reference to the mutation.
const ref = createServiceTicketRef(createServiceTicketVars);
// Variables can be defined inline as well.
const ref = createServiceTicketRef({ ticketNumber: ..., clientId: ..., serviceTypeId: ..., title: ..., description: ..., deviceName: ..., deviceSerialNumber: ..., priority: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createServiceTicketRef(dataConnect, createServiceTicketVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.serviceTicket_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.serviceTicket_insert);
});
```

## ClaimServiceTicket
You can execute the `ClaimServiceTicket` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
claimServiceTicket(vars: ClaimServiceTicketVariables): MutationPromise<ClaimServiceTicketData, ClaimServiceTicketVariables>;

interface ClaimServiceTicketRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: ClaimServiceTicketVariables): MutationRef<ClaimServiceTicketData, ClaimServiceTicketVariables>;
}
export const claimServiceTicketRef: ClaimServiceTicketRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
claimServiceTicket(dc: DataConnect, vars: ClaimServiceTicketVariables): MutationPromise<ClaimServiceTicketData, ClaimServiceTicketVariables>;

interface ClaimServiceTicketRef {
  ...
  (dc: DataConnect, vars: ClaimServiceTicketVariables): MutationRef<ClaimServiceTicketData, ClaimServiceTicketVariables>;
}
export const claimServiceTicketRef: ClaimServiceTicketRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the claimServiceTicketRef:
```typescript
const name = claimServiceTicketRef.operationName;
console.log(name);
```

### Variables
The `ClaimServiceTicket` mutation requires an argument of type `ClaimServiceTicketVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ClaimServiceTicketVariables {
  id: UUIDString;
  technicianId: UUIDString;
}
```
### Return Type
Recall that executing the `ClaimServiceTicket` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ClaimServiceTicketData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ClaimServiceTicketData {
  updated: number;
  ticketStatusHistory_insert: TicketStatusHistory_Key;
}
```
### Using `ClaimServiceTicket`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, claimServiceTicket, ClaimServiceTicketVariables } from '@pcmaker/dataconnect';

// The `ClaimServiceTicket` mutation requires an argument of type `ClaimServiceTicketVariables`:
const claimServiceTicketVars: ClaimServiceTicketVariables = {
  id: ...,
  technicianId: ...,
};

// Call the `claimServiceTicket()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await claimServiceTicket(claimServiceTicketVars);
// Variables can be defined inline as well.
const { data } = await claimServiceTicket({ id: ..., technicianId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await claimServiceTicket(dataConnect, claimServiceTicketVars);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
claimServiceTicket(claimServiceTicketVars).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

### Using `ClaimServiceTicket`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, claimServiceTicketRef, ClaimServiceTicketVariables } from '@pcmaker/dataconnect';

// The `ClaimServiceTicket` mutation requires an argument of type `ClaimServiceTicketVariables`:
const claimServiceTicketVars: ClaimServiceTicketVariables = {
  id: ...,
  technicianId: ...,
};

// Call the `claimServiceTicketRef()` function to get a reference to the mutation.
const ref = claimServiceTicketRef(claimServiceTicketVars);
// Variables can be defined inline as well.
const ref = claimServiceTicketRef({ id: ..., technicianId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = claimServiceTicketRef(dataConnect, claimServiceTicketVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

## ChangeServiceTicketStatus
You can execute the `ChangeServiceTicketStatus` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
changeServiceTicketStatus(vars: ChangeServiceTicketStatusVariables): MutationPromise<ChangeServiceTicketStatusData, ChangeServiceTicketStatusVariables>;

interface ChangeServiceTicketStatusRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: ChangeServiceTicketStatusVariables): MutationRef<ChangeServiceTicketStatusData, ChangeServiceTicketStatusVariables>;
}
export const changeServiceTicketStatusRef: ChangeServiceTicketStatusRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
changeServiceTicketStatus(dc: DataConnect, vars: ChangeServiceTicketStatusVariables): MutationPromise<ChangeServiceTicketStatusData, ChangeServiceTicketStatusVariables>;

interface ChangeServiceTicketStatusRef {
  ...
  (dc: DataConnect, vars: ChangeServiceTicketStatusVariables): MutationRef<ChangeServiceTicketStatusData, ChangeServiceTicketStatusVariables>;
}
export const changeServiceTicketStatusRef: ChangeServiceTicketStatusRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the changeServiceTicketStatusRef:
```typescript
const name = changeServiceTicketStatusRef.operationName;
console.log(name);
```

### Variables
The `ChangeServiceTicketStatus` mutation requires an argument of type `ChangeServiceTicketStatusVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface ChangeServiceTicketStatusVariables {
  id: UUIDString;
  technicianId: UUIDString;
  oldStatus: TicketStatus;
  newStatus: TicketStatus;
  comment?: string | null;
}
```
### Return Type
Recall that executing the `ChangeServiceTicketStatus` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `ChangeServiceTicketStatusData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface ChangeServiceTicketStatusData {
  updated: number;
  ticketStatusHistory_insert: TicketStatusHistory_Key;
}
```
### Using `ChangeServiceTicketStatus`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, changeServiceTicketStatus, ChangeServiceTicketStatusVariables } from '@pcmaker/dataconnect';

// The `ChangeServiceTicketStatus` mutation requires an argument of type `ChangeServiceTicketStatusVariables`:
const changeServiceTicketStatusVars: ChangeServiceTicketStatusVariables = {
  id: ...,
  technicianId: ...,
  oldStatus: ...,
  newStatus: ...,
  comment: ..., // optional
};

// Call the `changeServiceTicketStatus()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await changeServiceTicketStatus(changeServiceTicketStatusVars);
// Variables can be defined inline as well.
const { data } = await changeServiceTicketStatus({ id: ..., technicianId: ..., oldStatus: ..., newStatus: ..., comment: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await changeServiceTicketStatus(dataConnect, changeServiceTicketStatusVars);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
changeServiceTicketStatus(changeServiceTicketStatusVars).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

### Using `ChangeServiceTicketStatus`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, changeServiceTicketStatusRef, ChangeServiceTicketStatusVariables } from '@pcmaker/dataconnect';

// The `ChangeServiceTicketStatus` mutation requires an argument of type `ChangeServiceTicketStatusVariables`:
const changeServiceTicketStatusVars: ChangeServiceTicketStatusVariables = {
  id: ...,
  technicianId: ...,
  oldStatus: ...,
  newStatus: ...,
  comment: ..., // optional
};

// Call the `changeServiceTicketStatusRef()` function to get a reference to the mutation.
const ref = changeServiceTicketStatusRef(changeServiceTicketStatusVars);
// Variables can be defined inline as well.
const ref = changeServiceTicketStatusRef({ id: ..., technicianId: ..., oldStatus: ..., newStatus: ..., comment: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = changeServiceTicketStatusRef(dataConnect, changeServiceTicketStatusVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

## CancelOwnServiceTicket
You can execute the `CancelOwnServiceTicket` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
cancelOwnServiceTicket(vars: CancelOwnServiceTicketVariables): MutationPromise<CancelOwnServiceTicketData, CancelOwnServiceTicketVariables>;

interface CancelOwnServiceTicketRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CancelOwnServiceTicketVariables): MutationRef<CancelOwnServiceTicketData, CancelOwnServiceTicketVariables>;
}
export const cancelOwnServiceTicketRef: CancelOwnServiceTicketRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
cancelOwnServiceTicket(dc: DataConnect, vars: CancelOwnServiceTicketVariables): MutationPromise<CancelOwnServiceTicketData, CancelOwnServiceTicketVariables>;

interface CancelOwnServiceTicketRef {
  ...
  (dc: DataConnect, vars: CancelOwnServiceTicketVariables): MutationRef<CancelOwnServiceTicketData, CancelOwnServiceTicketVariables>;
}
export const cancelOwnServiceTicketRef: CancelOwnServiceTicketRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the cancelOwnServiceTicketRef:
```typescript
const name = cancelOwnServiceTicketRef.operationName;
console.log(name);
```

### Variables
The `CancelOwnServiceTicket` mutation requires an argument of type `CancelOwnServiceTicketVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CancelOwnServiceTicketVariables {
  id: UUIDString;
  clientId: UUIDString;
}
```
### Return Type
Recall that executing the `CancelOwnServiceTicket` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CancelOwnServiceTicketData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CancelOwnServiceTicketData {
  updated: number;
  ticketStatusHistory_insert: TicketStatusHistory_Key;
}
```
### Using `CancelOwnServiceTicket`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, cancelOwnServiceTicket, CancelOwnServiceTicketVariables } from '@pcmaker/dataconnect';

// The `CancelOwnServiceTicket` mutation requires an argument of type `CancelOwnServiceTicketVariables`:
const cancelOwnServiceTicketVars: CancelOwnServiceTicketVariables = {
  id: ...,
  clientId: ..., 
};

// Call the `cancelOwnServiceTicket()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await cancelOwnServiceTicket(cancelOwnServiceTicketVars);
// Variables can be defined inline as well.
const { data } = await cancelOwnServiceTicket({ id: ..., clientId: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await cancelOwnServiceTicket(dataConnect, cancelOwnServiceTicketVars);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
cancelOwnServiceTicket(cancelOwnServiceTicketVars).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

### Using `CancelOwnServiceTicket`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, cancelOwnServiceTicketRef, CancelOwnServiceTicketVariables } from '@pcmaker/dataconnect';

// The `CancelOwnServiceTicket` mutation requires an argument of type `CancelOwnServiceTicketVariables`:
const cancelOwnServiceTicketVars: CancelOwnServiceTicketVariables = {
  id: ...,
  clientId: ..., 
};

// Call the `cancelOwnServiceTicketRef()` function to get a reference to the mutation.
const ref = cancelOwnServiceTicketRef(cancelOwnServiceTicketVars);
// Variables can be defined inline as well.
const ref = cancelOwnServiceTicketRef({ id: ..., clientId: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = cancelOwnServiceTicketRef(dataConnect, cancelOwnServiceTicketVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

## AssignServiceTicket
You can execute the `AssignServiceTicket` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
assignServiceTicket(vars: AssignServiceTicketVariables): MutationPromise<AssignServiceTicketData, AssignServiceTicketVariables>;

interface AssignServiceTicketRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: AssignServiceTicketVariables): MutationRef<AssignServiceTicketData, AssignServiceTicketVariables>;
}
export const assignServiceTicketRef: AssignServiceTicketRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
assignServiceTicket(dc: DataConnect, vars: AssignServiceTicketVariables): MutationPromise<AssignServiceTicketData, AssignServiceTicketVariables>;

interface AssignServiceTicketRef {
  ...
  (dc: DataConnect, vars: AssignServiceTicketVariables): MutationRef<AssignServiceTicketData, AssignServiceTicketVariables>;
}
export const assignServiceTicketRef: AssignServiceTicketRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the assignServiceTicketRef:
```typescript
const name = assignServiceTicketRef.operationName;
console.log(name);
```

### Variables
The `AssignServiceTicket` mutation requires an argument of type `AssignServiceTicketVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface AssignServiceTicketVariables {
  id: UUIDString;
  technicianId: UUIDString;
  actorId: UUIDString;
  oldStatus: TicketStatus;
  newStatus: TicketStatus;
  expectedUpdatedAt?: TimestampString | null;
  neverUpdated: boolean;
  comment: string;
}
```
### Return Type
Recall that executing the `AssignServiceTicket` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `AssignServiceTicketData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface AssignServiceTicketData {
  updated: number;
  ticketStatusHistory_insert: TicketStatusHistory_Key;
}
```
### Using `AssignServiceTicket`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, assignServiceTicket, AssignServiceTicketVariables } from '@pcmaker/dataconnect';

// The `AssignServiceTicket` mutation requires an argument of type `AssignServiceTicketVariables`:
const assignServiceTicketVars: AssignServiceTicketVariables = {
  id: ...,
  technicianId: ...,
  actorId: ...,
  oldStatus: ...,
  newStatus: ...,
  expectedUpdatedAt: ..., // optional
  neverUpdated: ...,
  comment: ...,
};

// Call the `assignServiceTicket()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await assignServiceTicket(assignServiceTicketVars);
// Variables can be defined inline as well.
const { data } = await assignServiceTicket({ id: ..., technicianId: ..., actorId: ..., oldStatus: ..., newStatus: ..., expectedUpdatedAt: ..., neverUpdated: ..., comment: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await assignServiceTicket(dataConnect, assignServiceTicketVars);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
assignServiceTicket(assignServiceTicketVars).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

### Using `AssignServiceTicket`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, assignServiceTicketRef, AssignServiceTicketVariables } from '@pcmaker/dataconnect';

// The `AssignServiceTicket` mutation requires an argument of type `AssignServiceTicketVariables`:
const assignServiceTicketVars: AssignServiceTicketVariables = {
  id: ...,
  technicianId: ...,
  actorId: ...,
  oldStatus: ...,
  newStatus: ...,
  expectedUpdatedAt: ..., // optional
  neverUpdated: ...,
  comment: ...,
};

// Call the `assignServiceTicketRef()` function to get a reference to the mutation.
const ref = assignServiceTicketRef(assignServiceTicketVars);
// Variables can be defined inline as well.
const ref = assignServiceTicketRef({ id: ..., technicianId: ..., actorId: ..., oldStatus: ..., newStatus: ..., expectedUpdatedAt: ..., neverUpdated: ..., comment: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = assignServiceTicketRef(dataConnect, assignServiceTicketVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

## UpdateServiceTicketCosts
You can execute the `UpdateServiceTicketCosts` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
updateServiceTicketCosts(vars: UpdateServiceTicketCostsVariables): MutationPromise<UpdateServiceTicketCostsData, UpdateServiceTicketCostsVariables>;

interface UpdateServiceTicketCostsRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: UpdateServiceTicketCostsVariables): MutationRef<UpdateServiceTicketCostsData, UpdateServiceTicketCostsVariables>;
}
export const updateServiceTicketCostsRef: UpdateServiceTicketCostsRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
updateServiceTicketCosts(dc: DataConnect, vars: UpdateServiceTicketCostsVariables): MutationPromise<UpdateServiceTicketCostsData, UpdateServiceTicketCostsVariables>;

interface UpdateServiceTicketCostsRef {
  ...
  (dc: DataConnect, vars: UpdateServiceTicketCostsVariables): MutationRef<UpdateServiceTicketCostsData, UpdateServiceTicketCostsVariables>;
}
export const updateServiceTicketCostsRef: UpdateServiceTicketCostsRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the updateServiceTicketCostsRef:
```typescript
const name = updateServiceTicketCostsRef.operationName;
console.log(name);
```

### Variables
The `UpdateServiceTicketCosts` mutation requires an argument of type `UpdateServiceTicketCostsVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface UpdateServiceTicketCostsVariables {
  id: UUIDString;
  actorId: UUIDString;
  status: TicketStatus;
  estimatedCost?: number | null;
  finalCost?: number | null;
  expectedUpdatedAt?: TimestampString | null;
  neverUpdated: boolean;
  comment: string;
}
```
### Return Type
Recall that executing the `UpdateServiceTicketCosts` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `UpdateServiceTicketCostsData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface UpdateServiceTicketCostsData {
  updated: number;
  ticketStatusHistory_insert: TicketStatusHistory_Key;
}
```
### Using `UpdateServiceTicketCosts`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, updateServiceTicketCosts, UpdateServiceTicketCostsVariables } from '@pcmaker/dataconnect';

// The `UpdateServiceTicketCosts` mutation requires an argument of type `UpdateServiceTicketCostsVariables`:
const updateServiceTicketCostsVars: UpdateServiceTicketCostsVariables = {
  id: ...,
  actorId: ...,
  status: ...,
  estimatedCost: ..., // optional
  finalCost: ..., // optional
  expectedUpdatedAt: ..., // optional
  neverUpdated: ...,
  comment: ...,
};

// Call the `updateServiceTicketCosts()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await updateServiceTicketCosts(updateServiceTicketCostsVars);
// Variables can be defined inline as well.
const { data } = await updateServiceTicketCosts({ id: ..., actorId: ..., status: ..., estimatedCost: ..., finalCost: ..., expectedUpdatedAt: ..., neverUpdated: ..., comment: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await updateServiceTicketCosts(dataConnect, updateServiceTicketCostsVars);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
updateServiceTicketCosts(updateServiceTicketCostsVars).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

### Using `UpdateServiceTicketCosts`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, updateServiceTicketCostsRef, UpdateServiceTicketCostsVariables } from '@pcmaker/dataconnect';

// The `UpdateServiceTicketCosts` mutation requires an argument of type `UpdateServiceTicketCostsVariables`:
const updateServiceTicketCostsVars: UpdateServiceTicketCostsVariables = {
  id: ...,
  actorId: ...,
  status: ...,
  estimatedCost: ..., // optional
  finalCost: ..., // optional
  expectedUpdatedAt: ..., // optional
  neverUpdated: ...,
  comment: ...,
};

// Call the `updateServiceTicketCostsRef()` function to get a reference to the mutation.
const ref = updateServiceTicketCostsRef(updateServiceTicketCostsVars);
// Variables can be defined inline as well.
const ref = updateServiceTicketCostsRef({ id: ..., actorId: ..., status: ..., estimatedCost: ..., finalCost: ..., expectedUpdatedAt: ..., neverUpdated: ..., comment: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = updateServiceTicketCostsRef(dataConnect, updateServiceTicketCostsVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.updated);
console.log(data.ticketStatusHistory_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.updated);
  console.log(data.ticketStatusHistory_insert);
});
```

## AddTicketComment
You can execute the `AddTicketComment` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
addTicketComment(vars: AddTicketCommentVariables): MutationPromise<AddTicketCommentData, AddTicketCommentVariables>;

interface AddTicketCommentRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: AddTicketCommentVariables): MutationRef<AddTicketCommentData, AddTicketCommentVariables>;
}
export const addTicketCommentRef: AddTicketCommentRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
addTicketComment(dc: DataConnect, vars: AddTicketCommentVariables): MutationPromise<AddTicketCommentData, AddTicketCommentVariables>;

interface AddTicketCommentRef {
  ...
  (dc: DataConnect, vars: AddTicketCommentVariables): MutationRef<AddTicketCommentData, AddTicketCommentVariables>;
}
export const addTicketCommentRef: AddTicketCommentRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the addTicketCommentRef:
```typescript
const name = addTicketCommentRef.operationName;
console.log(name);
```

### Variables
The `AddTicketComment` mutation requires an argument of type `AddTicketCommentVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface AddTicketCommentVariables {
  ticketId: UUIDString;
  authorId: UUIDString;
  content: string;
  isInternal?: boolean | null;
}
```
### Return Type
Recall that executing the `AddTicketComment` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `AddTicketCommentData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface AddTicketCommentData {
  ticketComment_insert: TicketComment_Key;
}
```
### Using `AddTicketComment`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, addTicketComment, AddTicketCommentVariables } from '@pcmaker/dataconnect';

// The `AddTicketComment` mutation requires an argument of type `AddTicketCommentVariables`:
const addTicketCommentVars: AddTicketCommentVariables = {
  ticketId: ..., 
  authorId: ..., 
  content: ..., 
  isInternal: ..., // optional
};

// Call the `addTicketComment()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await addTicketComment(addTicketCommentVars);
// Variables can be defined inline as well.
const { data } = await addTicketComment({ ticketId: ..., authorId: ..., content: ..., isInternal: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await addTicketComment(dataConnect, addTicketCommentVars);

console.log(data.ticketComment_insert);

// Or, you can use the `Promise` API.
addTicketComment(addTicketCommentVars).then((response) => {
  const data = response.data;
  console.log(data.ticketComment_insert);
});
```

### Using `AddTicketComment`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, addTicketCommentRef, AddTicketCommentVariables } from '@pcmaker/dataconnect';

// The `AddTicketComment` mutation requires an argument of type `AddTicketCommentVariables`:
const addTicketCommentVars: AddTicketCommentVariables = {
  ticketId: ..., 
  authorId: ..., 
  content: ..., 
  isInternal: ..., // optional
};

// Call the `addTicketCommentRef()` function to get a reference to the mutation.
const ref = addTicketCommentRef(addTicketCommentVars);
// Variables can be defined inline as well.
const ref = addTicketCommentRef({ ticketId: ..., authorId: ..., content: ..., isInternal: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = addTicketCommentRef(dataConnect, addTicketCommentVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.ticketComment_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.ticketComment_insert);
});
```

## CreatePcConfiguration
You can execute the `CreatePcConfiguration` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
createPcConfiguration(vars: CreatePcConfigurationVariables): MutationPromise<CreatePcConfigurationData, CreatePcConfigurationVariables>;

interface CreatePcConfigurationRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: CreatePcConfigurationVariables): MutationRef<CreatePcConfigurationData, CreatePcConfigurationVariables>;
}
export const createPcConfigurationRef: CreatePcConfigurationRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
createPcConfiguration(dc: DataConnect, vars: CreatePcConfigurationVariables): MutationPromise<CreatePcConfigurationData, CreatePcConfigurationVariables>;

interface CreatePcConfigurationRef {
  ...
  (dc: DataConnect, vars: CreatePcConfigurationVariables): MutationRef<CreatePcConfigurationData, CreatePcConfigurationVariables>;
}
export const createPcConfigurationRef: CreatePcConfigurationRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the createPcConfigurationRef:
```typescript
const name = createPcConfigurationRef.operationName;
console.log(name);
```

### Variables
The `CreatePcConfiguration` mutation requires an argument of type `CreatePcConfigurationVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface CreatePcConfigurationVariables {
  userId: UUIDString;
  name: string;
  description?: string | null;
  totalPrice?: number | null;
  estimatedPerformance?: number | null;
  isPublic?: boolean | null;
}
```
### Return Type
Recall that executing the `CreatePcConfiguration` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `CreatePcConfigurationData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface CreatePcConfigurationData {
  pcConfiguration_insert: PcConfiguration_Key;
}
```
### Using `CreatePcConfiguration`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, createPcConfiguration, CreatePcConfigurationVariables } from '@pcmaker/dataconnect';

// The `CreatePcConfiguration` mutation requires an argument of type `CreatePcConfigurationVariables`:
const createPcConfigurationVars: CreatePcConfigurationVariables = {
  userId: ..., 
  name: ..., 
  description: ..., // optional
  totalPrice: ..., // optional
  estimatedPerformance: ..., // optional
  isPublic: ..., // optional
};

// Call the `createPcConfiguration()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await createPcConfiguration(createPcConfigurationVars);
// Variables can be defined inline as well.
const { data } = await createPcConfiguration({ userId: ..., name: ..., description: ..., totalPrice: ..., estimatedPerformance: ..., isPublic: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await createPcConfiguration(dataConnect, createPcConfigurationVars);

console.log(data.pcConfiguration_insert);

// Or, you can use the `Promise` API.
createPcConfiguration(createPcConfigurationVars).then((response) => {
  const data = response.data;
  console.log(data.pcConfiguration_insert);
});
```

### Using `CreatePcConfiguration`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, createPcConfigurationRef, CreatePcConfigurationVariables } from '@pcmaker/dataconnect';

// The `CreatePcConfiguration` mutation requires an argument of type `CreatePcConfigurationVariables`:
const createPcConfigurationVars: CreatePcConfigurationVariables = {
  userId: ..., 
  name: ..., 
  description: ..., // optional
  totalPrice: ..., // optional
  estimatedPerformance: ..., // optional
  isPublic: ..., // optional
};

// Call the `createPcConfigurationRef()` function to get a reference to the mutation.
const ref = createPcConfigurationRef(createPcConfigurationVars);
// Variables can be defined inline as well.
const ref = createPcConfigurationRef({ userId: ..., name: ..., description: ..., totalPrice: ..., estimatedPerformance: ..., isPublic: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = createPcConfigurationRef(dataConnect, createPcConfigurationVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.pcConfiguration_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.pcConfiguration_insert);
});
```

## AddConfigurationComponent
You can execute the `AddConfigurationComponent` mutation using the following action shortcut function, or by calling `executeMutation()` after calling the following `MutationRef` function, both of which are defined in [dataconnect-generated/index.d.ts](./index.d.ts):
```typescript
addConfigurationComponent(vars: AddConfigurationComponentVariables): MutationPromise<AddConfigurationComponentData, AddConfigurationComponentVariables>;

interface AddConfigurationComponentRef {
  ...
  /* Allow users to create refs without passing in DataConnect */
  (vars: AddConfigurationComponentVariables): MutationRef<AddConfigurationComponentData, AddConfigurationComponentVariables>;
}
export const addConfigurationComponentRef: AddConfigurationComponentRef;
```
You can also pass in a `DataConnect` instance to the action shortcut function or `MutationRef` function.
```typescript
addConfigurationComponent(dc: DataConnect, vars: AddConfigurationComponentVariables): MutationPromise<AddConfigurationComponentData, AddConfigurationComponentVariables>;

interface AddConfigurationComponentRef {
  ...
  (dc: DataConnect, vars: AddConfigurationComponentVariables): MutationRef<AddConfigurationComponentData, AddConfigurationComponentVariables>;
}
export const addConfigurationComponentRef: AddConfigurationComponentRef;
```

If you need the name of the operation without creating a ref, you can retrieve the operation name by calling the `operationName` property on the addConfigurationComponentRef:
```typescript
const name = addConfigurationComponentRef.operationName;
console.log(name);
```

### Variables
The `AddConfigurationComponent` mutation requires an argument of type `AddConfigurationComponentVariables`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:

```typescript
export interface AddConfigurationComponentVariables {
  configurationId: UUIDString;
  componentId: UUIDString;
  quantity?: number | null;
  priceAtSelection: number;
  isSelected?: boolean | null;
}
```
### Return Type
Recall that executing the `AddConfigurationComponent` mutation returns a `MutationPromise` that resolves to an object with a `data` property.

The `data` property is an object of type `AddConfigurationComponentData`, which is defined in [dataconnect-generated/index.d.ts](./index.d.ts). It has the following fields:
```typescript
export interface AddConfigurationComponentData {
  configurationComponent_insert: ConfigurationComponent_Key;
}
```
### Using `AddConfigurationComponent`'s action shortcut function

```typescript
import { getDataConnect } from 'firebase/data-connect';
import { connectorConfig, addConfigurationComponent, AddConfigurationComponentVariables } from '@pcmaker/dataconnect';

// The `AddConfigurationComponent` mutation requires an argument of type `AddConfigurationComponentVariables`:
const addConfigurationComponentVars: AddConfigurationComponentVariables = {
  configurationId: ..., 
  componentId: ..., 
  quantity: ..., // optional
  priceAtSelection: ..., 
  isSelected: ..., // optional
};

// Call the `addConfigurationComponent()` function to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await addConfigurationComponent(addConfigurationComponentVars);
// Variables can be defined inline as well.
const { data } = await addConfigurationComponent({ configurationId: ..., componentId: ..., quantity: ..., priceAtSelection: ..., isSelected: ..., });

// You can also pass in a `DataConnect` instance to the action shortcut function.
const dataConnect = getDataConnect(connectorConfig);
const { data } = await addConfigurationComponent(dataConnect, addConfigurationComponentVars);

console.log(data.configurationComponent_insert);

// Or, you can use the `Promise` API.
addConfigurationComponent(addConfigurationComponentVars).then((response) => {
  const data = response.data;
  console.log(data.configurationComponent_insert);
});
```

### Using `AddConfigurationComponent`'s `MutationRef` function

```typescript
import { getDataConnect, executeMutation } from 'firebase/data-connect';
import { connectorConfig, addConfigurationComponentRef, AddConfigurationComponentVariables } from '@pcmaker/dataconnect';

// The `AddConfigurationComponent` mutation requires an argument of type `AddConfigurationComponentVariables`:
const addConfigurationComponentVars: AddConfigurationComponentVariables = {
  configurationId: ..., 
  componentId: ..., 
  quantity: ..., // optional
  priceAtSelection: ..., 
  isSelected: ..., // optional
};

// Call the `addConfigurationComponentRef()` function to get a reference to the mutation.
const ref = addConfigurationComponentRef(addConfigurationComponentVars);
// Variables can be defined inline as well.
const ref = addConfigurationComponentRef({ configurationId: ..., componentId: ..., quantity: ..., priceAtSelection: ..., isSelected: ..., });

// You can also pass in a `DataConnect` instance to the `MutationRef` function.
const dataConnect = getDataConnect(connectorConfig);
const ref = addConfigurationComponentRef(dataConnect, addConfigurationComponentVars);

// Call `executeMutation()` on the reference to execute the mutation.
// You can use the `await` keyword to wait for the promise to resolve.
const { data } = await executeMutation(ref);

console.log(data.configurationComponent_insert);

// Or, you can use the `Promise` API.
executeMutation(ref).then((response) => {
  const data = response.data;
  console.log(data.configurationComponent_insert);
});
```

