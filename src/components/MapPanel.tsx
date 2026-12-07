import { Component, lazy, Suspense } from "react";
import type { ReactNode } from "react";
import type { MapProps } from "./RouteMap";
const RouteMap = lazy(() => import("./RouteMap"));
class MapBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="map-unavailable" role="status">
        <h3>The map is unavailable.</h3>
        <p>
          Your journey is unchanged. Use the timeline or detailed changes to
          continue; replanning, applying and undoing still work.
        </p>
      </div>
    ) : (
      this.props.children
    );
  }
}
export default function MapPanel(props: MapProps) {
  return (
    <MapBoundary>
      <Suspense
        fallback={
          <p className="map-loading" role="status">
            Opening your local route map…
          </p>
        }
      >
        <RouteMap {...props} />
      </Suspense>
    </MapBoundary>
  );
}
