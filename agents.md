# Agents

This file documents the different agents that can be used to interact with this repository.

## UI Agent

The UI agent is responsible for managing the UI components in the `packages/ui` directory. It can be used to:

* Create new UI components
* Modify existing UI components
* List all available UI components

### Commands

* `ui:create-component <component-name>` - Creates a new UI component.
* `ui:modify-component <component-name> <modification-description>` - Modifies an existing UI component.
* `ui:list-components` - Lists all available UI components.

## API Agent

The API agent is responsible for managing the backend API in `apps/api`, the database schema in `apps/api/prisma`, and the shared API client in `packages/api-client`. It can be used to:

* Add new API endpoints
* Modify existing API endpoints
* Manage database schemas and Prisma migrations
* Update the shared API client when backend routes change
* List all available API endpoints

### Commands

* `api:create-endpoint <endpoint-name> <methods>` - Creates a new API endpoint and updates the API client.
* `api:modify-endpoint <endpoint-name> <modification-description>` - Modifies an existing API endpoint.
* `api:list-endpoints` - Lists all available API endpoints.
* `api:generate-migration <migration-name>` - Generates a new Prisma database migration.
* `api:update-client` - Regenerates or updates the `packages/api-client` based on current API endpoints.

## Web Agent

The Web agent is responsible for managing the Next.js application in the `apps/web` directory. It can be used to:

* Create new pages and components
* Modify existing pages and components
* Manage routing and navigation
* Integrate the API client into frontend views

### Commands

* `web:create-page <page-name>` - Creates a new Next.js page.
* `web:create-component <component-name>` - Creates a new React component specific to the web app.
* `web:modify-page <page-name> <modification-description>` - Modifies an existing page.
* `web:modify-component <component-name> <modification-description>` - Modifies an existing component.
* `web:manage-routing <routing-description>` - Manages routing and navigation configurations.

## Documentation Agent

The Documentation agent is responsible for generating documentation for the entire repository. It can be used to:

* Generate documentation for the API and its data models
* Generate documentation for the UI components
* Generate documentation for the Web application

### Commands

* `docs:generate-api` - Generates API documentation.
* `docs:generate-ui` - Generates documentation for the `packages/ui` component library.
* `docs:generate-web` - Generates documentation for the frontend web application structure.
* `docs:generate-all` - Generates and updates documentation across the entire monorepo.
