import { type RouteConfig, index, route, layout } from "@react-router/dev/routes";

export default [
    route("login", "routes/login.tsx"),
    layout("components/Layout.tsx", [
        index("routes/dashboard.tsx"),
        route("vault", "routes/vault.tsx"),
    ]),
] satisfies RouteConfig;
