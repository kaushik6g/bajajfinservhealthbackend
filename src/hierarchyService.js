const EDGE_REGEX = /^[A-Z]->[A-Z]$/;

function toTreeObject(root, childrenMap) {
  const buildNode = (node) => {
    const childMap = {};
    const children = childrenMap.get(node) || [];

    for (const child of children) {
      childMap[child] = buildNode(child);
    }

    return childMap;
  };

  return { [root]: buildNode(root) };
}

function getDepth(root, childrenMap) {
  const dfs = (node) => {
    const children = childrenMap.get(node) || [];
    if (children.length === 0) {
      return 1;
    }

    let maxDepth = 0;
    for (const child of children) {
      maxDepth = Math.max(maxDepth, dfs(child));
    }

    return 1 + maxDepth;
  };

  return dfs(root);
}

function hasCycleInGroup(root, groupNodes, childrenMap) {
  const groupSet = new Set(groupNodes);
  const visiting = new Set();
  const visited = new Set();

  const dfs = (node) => {
    if (visiting.has(node)) {
      return true;
    }
    if (visited.has(node)) {
      return false;
    }

    visiting.add(node);
    const children = childrenMap.get(node) || [];
    for (const child of children) {
      if (!groupSet.has(child)) {
        continue;
      }
      if (dfs(child)) {
        return true;
      }
    }

    visiting.delete(node);
    visited.add(node);
    return false;
  };

  for (const node of groupNodes) {
    if (dfs(node)) {
      return true;
    }
  }

  return false;
}

function buildGroups(nodes, edges) {
  const undirected = new Map();
  for (const node of nodes) {
    undirected.set(node, new Set());
  }

  for (const { parent, child } of edges) {
    undirected.get(parent).add(child);
    undirected.get(child).add(parent);
  }

  const visited = new Set();
  const groups = [];

  for (const node of nodes) {
    if (visited.has(node)) {
      continue;
    }

    const stack = [node];
    const component = [];
    visited.add(node);

    while (stack.length > 0) {
      const current = stack.pop();
      component.push(current);

      for (const neighbor of undirected.get(current)) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          stack.push(neighbor);
        }
      }
    }

    groups.push(component.sort());
  }

  return groups.sort((a, b) => a[0].localeCompare(b[0]));
}

function processHierarchies(rawData) {
  const invalidEntries = [];
  const duplicateEdges = [];

  const seenEdge = new Set();
  const duplicateRecorded = new Set();
  const childAlreadyAssigned = new Set();
  const acceptedEdges = [];
  const acceptedNodes = new Set();

  for (const raw of rawData) {
    const normalized = String(raw ?? "").trim();

    if (!EDGE_REGEX.test(normalized)) {
      invalidEntries.push(normalized);
      continue;
    }

    const [parent, child] = normalized.split("->");

    if (parent === child) {
      invalidEntries.push(normalized);
      continue;
    }

    if (seenEdge.has(normalized)) {
      if (!duplicateRecorded.has(normalized)) {
        duplicateEdges.push(normalized);
        duplicateRecorded.add(normalized);
      }
      continue;
    }
    seenEdge.add(normalized);

    if (childAlreadyAssigned.has(child)) {
      continue;
    }

    childAlreadyAssigned.add(child);
    acceptedEdges.push({ parent, child });
    acceptedNodes.add(parent);
    acceptedNodes.add(child);
  }

  const childrenMap = new Map();
  const appearsAsChild = new Set();
  for (const node of acceptedNodes) {
    childrenMap.set(node, []);
  }
  for (const { parent, child } of acceptedEdges) {
    childrenMap.get(parent).push(child);
    appearsAsChild.add(child);
  }
  for (const children of childrenMap.values()) {
    children.sort();
  }

  const groups = buildGroups(Array.from(acceptedNodes).sort(), acceptedEdges);

  const hierarchies = [];
  let totalTrees = 0;
  let totalCycles = 0;
  let largestTreeRoot = "";
  let largestTreeDepth = -1;

  for (const groupNodes of groups) {
    const roots = groupNodes.filter((node) => !appearsAsChild.has(node)).sort();
    const root = roots.length > 0 ? roots[0] : groupNodes[0];

    const hasCycle = hasCycleInGroup(root, groupNodes, childrenMap);
    if (hasCycle) {
      totalCycles += 1;
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
      continue;
    }

    totalTrees += 1;
    const depth = getDepth(root, childrenMap);
    const tree = toTreeObject(root, childrenMap);
    hierarchies.push({
      root,
      tree,
      depth
    });

    const shouldReplace =
      depth > largestTreeDepth ||
      (depth === largestTreeDepth && root.localeCompare(largestTreeRoot) < 0);
    if (shouldReplace) {
      largestTreeDepth = depth;
      largestTreeRoot = root;
    }
  }

  return {
    hierarchies,
    invalid_entries: invalidEntries,
    duplicate_edges: duplicateEdges,
    summary: {
      total_trees: totalTrees,
      total_cycles: totalCycles,
      largest_tree_root: largestTreeRoot
    }
  };
}

module.exports = {
  processHierarchies
};
