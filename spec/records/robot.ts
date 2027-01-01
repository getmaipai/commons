import robotBodies from "../vocab/robot-bodies.json";
import robotNetwork from "../vocab/robot-network.json";

export const ROBOT_CAPABILITIES = robotNetwork.capabilities;
export type RobotCapability = (typeof ROBOT_CAPABILITIES)[number];
export const ROBOT_CAPABILITY_ROLES = robotNetwork.capability_roles;
export const ROBOT_ROLES = robotNetwork.roles;
export const ROBOT_PORT_MIN = robotNetwork.port_range.min;
export const ROBOT_PORT_MAX = robotNetwork.port_range.max;
export const ROBOT_ROUTES = robotNetwork.routes;
export const ROBOT_CAPABILITY_VOCABULARY = ROBOT_CAPABILITIES;

function routePattern(path: string): RegExp {
  const source = path.replace(/:([A-Za-z][A-Za-z0-9_]*)|\[([A-Za-z0-9_-]+)\]\{([0-9,]+)\}/g, (_match, param: string | undefined, chars: string | undefined, bounds: string | undefined) => {
    if (param) return "[^/]+";
    return `[${chars}]${bounds ? `{${bounds}}` : ""}`;
  });
  return new RegExp(`^${source}$`);
}

export function matchRobotRoute(method: string, path: string): (typeof ROBOT_ROUTES)[number] | undefined {
  return ROBOT_ROUTES.find((route) => route.method === method && routePattern(route.path).test(path));
}

/** The one rule for what a robot's session reaches (plan C6). Deny by default: the route must be in the table, must not be a
 * pairing or enrollment route (the gateway admits those by their own rules, never a session), and needs no capability or one the
 * device was granted. */
export function robotSessionMayReach(method: string, path: string, capabilities?: readonly string[]): boolean {
  const route = matchRobotRoute(method, path);
  if (route === undefined || route.pairingGroup === "pairing" || route.pairingGroup === "enrollment") return false;
  return route.grant === "control" || (capabilities ?? []).includes(route.grant);
}

export function hostedRobotHasRequiredPorts(record: {
  capabilities: readonly RobotCapability[];
  ports: Partial<Record<(typeof ROBOT_ROLES)[number], number>>;
}): boolean {
  return record.capabilities.every((capability) =>
    (robotNetwork.capability_roles as Record<RobotCapability, readonly string[]>)[capability]!.every((role) =>
      record.ports[role as (typeof ROBOT_ROLES)[number]] !== undefined,
    ),
  );
}

/** One robot body (plan C5). `id` is the board name a robot checks in with, `discovery` the mDNS service type it advertises. */
export interface RobotBody {
  id: string;
  device_name: string;
  discovery: string;
  ssh_user: string;
  clip_class: string;
  /** A kept clip id that says a recorded bundle already holds this body's set, for when Home has forgotten the check-in. */
  bundle_marker: string;
  clip_lines: readonly { id: string; text: string }[];
}

export const ROBOT_BODIES: readonly RobotBody[] = robotBodies.bodies;

export function robotBody(board: string | null | undefined, bodies: readonly RobotBody[] = ROBOT_BODIES): RobotBody | undefined {
  return bodies.find((body) => body.id === board);
}
