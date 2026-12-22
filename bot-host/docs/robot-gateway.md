# Robot gateway

`maipai-bot-host run --gateway` serves a gateway-mode robot. Home assigns one leased port to each declared role in the port range in `spec/vocab/robot-network.json`. The gateway reads the route table from that same file and forwards permitted requests to Home at `127.0.0.1`.

Start it with a spec directory, device identity, roles, and role-to-port mapping:

```sh
MAIPAI_SPEC_DIR=/path/to/commons/spec \
maipai-bot-host run --gateway --device-id robot-123 \
  --roles control,voice,avatar,vision --ports control:62900,voice:62901,avatar:62902,vision:62903
```

The gateway accepts loopback, private LAN, and Tailscale CGNAT source addresses. It returns 404 for methods or paths outside the spec routes and for routes not granted to a listener role. Other routes never reach Home. Non-pairing requests need either a syntactically valid bearer token or Home's `session` cookie, including WebSocket upgrades. The gateway forwards only the `session` cookie pair and drops every other cookie. Home validates the credential and rejects a mismatch between a bearer token and the stamped device id. Only routes explicitly marked as pairing or enrollment in the spec permit the pairing exception.

If a request includes `Origin`, its host and port must exactly match the request's `Host`; otherwise the gateway returns 403 before contacting Home. This blocks browser requests from another website from using a robot's session cookie through a gateway port. Requests without `Origin` are allowed. The gateway never forwards `Origin`, because Home treats its absence as same-origin. Upstream `Host` always names Home, for both HTTP and WebSocket requests. Failures are limited per source address.

Keep each listener associated with one device and persist the assigned role ports with the host configuration. Do not put the token in a URL or log it. This gateway uses plain HTTP inside the robot's private network or WireGuard connection.
