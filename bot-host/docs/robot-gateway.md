# Robot gateway

`maipai-bot-host run --gateway` serves a gateway-mode robot. Home assigns one leased port to each declared role in the port range in `spec/vocab/robot-network.json`. The gateway reads the route table from that same file and forwards permitted requests to Home at `127.0.0.1`.

Start it with a spec directory, device identity, token, roles, and role-to-port mapping:

```sh
MAIPAI_SPEC_DIR=/path/to/commons/spec \
maipai-bot-host run --gateway --device-id robot-123 --device-token "$DEVICE_TOKEN" \
  --roles control,voice,avatar,vision --ports control:62900,voice:62901,avatar:62902,vision:62903
```

The gateway accepts loopback, private LAN, and Tailscale CGNAT source addresses. It returns 404 for methods or paths outside the spec routes and for routes not granted to a listener role. Other routes never reach Home. Requests need a valid device bearer token, including WebSocket upgrades; only routes explicitly marked as pairing or enrollment in the spec permit the pairing exception. Failures are limited per source address.

Keep each listener associated with one device and persist the assigned role ports with the host configuration. Do not put the token in a URL or log it. This gateway uses plain HTTP inside the robot's private network or WireGuard connection.
