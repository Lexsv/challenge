# MCP OAuth in the application

In Plugins → MCP Servers, choose Add or select a server in Browse. Review the endpoint, select OAuth 2.0, and choose **Authorize**. The application saves the connection and starts PKCE authorization. On macOS it opens the default browser. Other deployments, and Macs where the system opener is unavailable, offer **Continue in browser**. Complete consent and return to the application. The backend exchanges the code and discovers the tool catalog. Connection details show authorization status and the access-token expiration when supplied.

Browse can recognize structured, required bearer and custom-header declarations on the selected remote. The public registry schema has no standard OAuth method declaration. For incomplete records the form asks the user to choose. Back restores the open catalog search and scroll position. Cancel ends the flow. An explicit authorization start saves a connection even if the user subsequently cancels consent.

## Client registration

The application uses a loopback redirect and PKCE S256 for both public clients and clients with a backend-held secret. The settings form accepts a pre-registered **public** client ID and its exact issuer. For a confidential pre-registration, provision the registration on the backend and leave those optional settings fields empty. Always use the same local UI origin as the registered redirect.

The application reuses a bound registration. For a new public client it can use a deployment-owned HTTPS client metadata document configured by `DAY20_MCP_CLIENT_METADATA_URL` when the issuer advertises support. Otherwise it can register its own application identity at the advertised dynamic registration endpoint. It prefers public authentication where available, then advertised `client_secret_basic`, then `client_secret_post`. It uses the agreed method for both code exchange and refresh. A client that requires publisher admission needs the publisher's approval. [MCP client registration](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/client-registration)

### Provision or rotate a confidential client

Create the OAuth connection, register the application with the issuer using the exact callback shown in settings, and obtain the approved client information through the issuer's process. On the backend host, run `node server/provision-mcp-oauth.mjs <connection-uuid> keychain` with a private pipe on standard input. For the container deployment run it inside the backend container with `volume` in place of `keychain`. Use the same OS account, backend credential store and database as the running service.

The pipe accepts one JSON object. Supply the exact `issuer`, protected `resource`, `redirectUri`, `tokenEndpoint`, `clientId`, `clientSecret` and `method`. The method is either `client_secret_basic` or `client_secret_post`. Optional `expiresAt` is a Unix timestamp in seconds, with zero meaning no stated expiry. Have the provisioning system write directly to stdin. Keep the payload out of command arguments, shell history, files in the project and the browser. The command prints only the outcome.

Provision again with the same binding to rotate a client secret. An existing grant can refresh with the replacement secret for the same client and method. A changed client identity or rejected grant needs fresh consent. If dynamic registration has an unknown outcome after a lost response, the application stops before sending a second registration. Check the registration at the issuer and provision the recovered or newly approved credentials.

## Grant lifecycle

The application records a random credential reference and public status in SQLite. The scoped token set and issuer-bound registration use the existing backend credential store. Native deployments use macOS Keychain. The container store inherits the existing permission-protected volume and its encryption-at-rest policy. Browser consent transactions use one-time random state, last ten minutes and end on backend restart. Completed grants survive restart. Reconnect through the connection settings. Disconnect removes the stored tokens and ends local use. The bound client registration survives for reconnect. Deleting the connection removes its backend client credential. An owner can revoke remote consent through the issuer.

Chat, Manager, Scheduler and watches obtain bearer authorization through the shared transport. Before refreshing, the backend checks the protected resource, issuer and token endpoint. Concurrent operations coordinate by connection. A durable claim fences a rotating refresh token before exchange. If a crash or lost token response leaves rotation uncertain, start authorization again. A locked or unavailable credential store must be made accessible before unattended work can resume.

OAuth authorizes the connection to its remote service. Session attachments, task tool grants, and execution journals still control individual tool calls. A failed authorization after tool dispatch can leave the write outcome uncertain. Review the original operation before issuing another write. Authorizing again refreshes the catalog and restores eligible subscriptions. [MCP authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
