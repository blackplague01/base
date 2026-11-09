/**
 * THREE.SkeletonUtils (UMD / Standalone Standard Clone)
 * Permite clonar SkinnedMeshes e re-vincular os esqueletos perfeitamente para animações independentes.
 */
(function (global) {
  'use strict';

  function parallelTraverse(a, b, callback) {
    callback(a, b);
    for (let i = 0; i < a.children.length; i++) {
      parallelTraverse(a.children[i], b.children[i], callback);
    }
  }

  function clone(source) {
    const sourceLookup = new Map();
    const cloneLookup = new Map();
    const clone = source.clone();

    parallelTraverse(source, clone, function (sourceNode, clonedNode) {
      sourceLookup.set(clonedNode, sourceNode);
      cloneLookup.set(sourceNode, clonedNode);
    });

    clone.traverse(function (node) {
      if (!node.isSkinnedMesh) return;
      const clonedMesh = node;
      const sourceMesh = sourceLookup.get(node);
      if (!sourceMesh || !sourceMesh.skeleton) return;

      const sourceBones = sourceMesh.skeleton.bones;

      clonedMesh.skeleton = sourceMesh.skeleton.clone();
      if (sourceMesh.bindMatrix) {
        clonedMesh.bindMatrix.copy(sourceMesh.bindMatrix);
      }

      clonedMesh.skeleton.bones = sourceBones.map(function (bone) {
        return cloneLookup.get(bone) || bone;
      });

      clonedMesh.bind(clonedMesh.skeleton, clonedMesh.bindMatrix);
    });

    return clone;
  }

  if (typeof THREE !== 'undefined') {
    THREE.SkeletonUtils = THREE.SkeletonUtils || {};
    THREE.SkeletonUtils.clone = clone;
    THREE.SkeletonUtils.parallelTraverse = parallelTraverse;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { clone, parallelTraverse };
  }
})(typeof window !== 'undefined' ? window : globalThis);
