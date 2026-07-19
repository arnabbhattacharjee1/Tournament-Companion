import logging
import heapq
from typing import Dict, List, Tuple, Set, Optional, Any
from backend.app.services.maps_service import MOCK_STADIUMS

logger = logging.getLogger("tournament_companion.navigation_service")

class NavigationService:
    @staticmethod
    def build_graph(stadium_id: str = "metlife", accessibility_mode: bool = False) -> Tuple[Dict[str, List[Tuple[str, float]]], Dict[str, Dict]]:
        """
        Builds an adjacency list representation of the stadium.
        If accessibility_mode is True, excludes non-accessible nodes and path edges.
        """
        stadium = MOCK_STADIUMS.get(stadium_id.lower(), MOCK_STADIUMS["metlife"])
        nodes = stadium["accessibility_nodes"]
        connections = stadium["connections"]

        graph: Dict[str, List[Tuple[str, float]]] = {node_id: [] for node_id in nodes}
        
        # Build connections
        for u, v, weight in connections:
            u_node = nodes.get(u)
            v_node = nodes.get(v)
            if not u_node or not v_node:
                continue

            # If accessibility mode is True, ensure both nodes are accessible
            if accessibility_mode:
                if not u_node.get("accessible", False) or not v_node.get("accessible", False):
                    continue

            graph[u].append((v, float(weight)))
            graph[v].append((u, float(weight)))

        return graph, nodes

    @staticmethod
    def find_shortest_path(
        start: str,
        end: str,
        accessibility_mode: bool = False
    ) -> Optional[Tuple[List[str], List[Dict[str, Any]], float]]:
        """
        Calculates the shortest route between start and end using Dijkstra's algorithm.
        Returns path nodes list, waypoints data list, and total route weight.
        """
        graph, nodes = NavigationService.build_graph("metlife", accessibility_mode)

        # Resolve aliases
        start_resolved = NavigationService._resolve_node_id(start, nodes)
        end_resolved = NavigationService._resolve_node_id(end, nodes, start_resolved)

        if not start_resolved or not end_resolved:
            logger.warning(f"Could not resolve routing nodes. start: {start} -> {start_resolved}, end: {end} -> {end_resolved}")
            return None

        if start_resolved not in graph or end_resolved not in graph:
            logger.warning(f"Resolved nodes not in active graph graph structure (possibly due to accessibility filters).")
            return None

        # Dijkstra
        pq: List[Tuple[float, str, List[str]]] = [(0.0, start_resolved, [start_resolved])]
        visited: Set[str] = set()

        while pq:
            cost, current, path = heapq.heappop(pq)

            if current in visited:
                continue
            visited.add(current)

            if current == end_resolved:
                # Compile waypoint schemas
                waypoints = []
                for p in path:
                    node_data = nodes[p]
                    waypoints.append({
                        "node_id": p,
                        "label": node_data["label"],
                        "x": float(node_data["x"]),
                        "y": float(node_data["y"])
                    })
                return path, waypoints, cost

            for neighbor, weight in graph.get(current, []):
                if neighbor not in visited:
                    heapq.heappush(pq, (cost + weight, neighbor, path + [neighbor]))

        return None

    @staticmethod
    def generate_directions(path: List[str], nodes: Dict[str, Dict]) -> List[str]:
        """Generates clear turn-by-turn directions based on nodes list."""
        if not path:
            return ["No path available."]
        if len(path) == 1:
            return [f"You are already at {nodes[path[0]]['label']}."]

        directions = []
        directions.append(f"Start at {nodes[path[0]]['label']}.")

        for i in range(1, len(path)):
            prev = nodes[path[i-1]]
            curr = nodes[path[i]]
            
            # Formulate instructions based on node classifications
            if "ramp" in curr["label"].lower():
                directions.append(f"Take the {curr['label']} up to the concourse.")
            elif "restroom" in curr["label"].lower():
                directions.append(f"Proceed directly to the {curr['label']}.")
            elif "first aid" in curr["label"].lower():
                directions.append(f"Head towards the {curr['label']} for assistance.")
            elif "gate" in curr["label"].lower():
                directions.append(f"Move towards exit exit marker {curr['label']}.")
            else:
                directions.append(f"Walk from {prev['label']} to {curr['label']}.")

        directions.append(f"Arrived at your destination: {nodes[path[-1]]['label']}.")
        return directions

    @staticmethod
    def _resolve_node_id(query: str, nodes: Dict[str, Dict], start_node_id: str = None) -> Optional[str]:
        """Resolves fuzzy queries or names to exact node IDs."""
        q = query.upper().strip()
        if q in nodes:
            return q

        # Keyword mapping
        if "GATE A" in q or "GATE_A" in q:
            return "GATE_A"
        if "GATE B" in q or "GATE_B" in q:
            return "GATE_B"
        if "GATE C" in q or "GATE_C" in q:
            return "GATE_C"
        if "GATE D" in q or "GATE_D" in q:
            return "GATE_D"
        if "SECTION 102" in q or "SEC 102" in q:
            return "SEC_102"
        if "SECTION 101" in q or "SEC 101" in q:
            return "SEC_101"
        if "SECTION 120" in q or "SEC 120" in q:
            return "SEC_120"
        if "SECTION 124" in q or "SEC 124" in q:
            return "SEC_124"
        if "FIRST AID" in q or "MEDICAL" in q:
            return "FIRST_AID"
        if "HALAL" in q or "GLUTEN" in q or "FOOD" in q or "CONCESSION" in q:
            return "CONCESSION_1"
        
        # Searching closest restrooms
        if "RESTROOM" in q or "TOILET" in q or "BATHROOM" in q:
            # Pick first available matching restroom
            is_acc = "ACCESSIBLE" in q or "WHEELCHAIR" in q or "HANDICAP" in q
            # If start_node_id is provided, choose the closest restroom
            # For simplicity:
            if is_acc:
                return "RESTROOM_ACC_1" if start_node_id != "RAMP_2" else "RESTROOM_ACC_2"
            return "RESTROOM_STD_1"

        # Search by substring matching in label
        for k, v in nodes.items():
            if q in v["label"].upper():
                return k

        return None
