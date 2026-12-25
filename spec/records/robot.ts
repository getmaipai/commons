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

export function robotSessionMayReach(method: string, path: string): boolean {
  const route = matchRobotRoute(method, path);
  // Pairing and enrollment routes carry no session: the gateway admits them by their own rules, never a robot session.
  return route !== undefined && route.pairingGroup !== "pairing" && route.pairingGroup !== "enrollment";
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
