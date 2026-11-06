import fs from "node:fs";

const gltfPath = "04 - Estacao/consola/node_modules/three/examples/jsm/loaders/GLTFLoader.js";
const bguPath = "04 - Estacao/consola/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js";
const skelPath = "04 - Estacao/consola/node_modules/three/examples/jsm/utils/SkeletonUtils.js";

let code = fs.readFileSync(gltfPath, "utf8");
const bguCode = fs.readFileSync(bguPath, "utf8");
const skelCode = fs.readFileSync(skelPath, "utf8");

// Extrai toTrianglesDrawMode de BufferGeometryUtils.js
const mToTri = bguCode.match(/function toTrianglesDrawMode\([\s\S]*?\n\}/);
const toTriFn = mToTri ? mToTri[0] : "";

// Extrai parallelTraverse e clone de SkeletonUtils.js
const mParallel = skelCode.match(/function parallelTraverse\([\s\S]*?\n\}/);
const mClone = skelCode.match(/function clone\( source \)[\s\S]*?\n\}/);
const skelFns = (mParallel ? mParallel[0] : "") + "\n\n" + (mClone ? mClone[0] : "");

// Converte imports de Three.js para const desestruturado de THREE global com shims para Three.js r128
code = code.replace(/import\s*\{([\s\S]*?)\}\s*from\s*['"]three['"];/, (match, p1) => {
  let cleaned = p1.replace(/\bColorManagement\s*,?/g, '')
                  .replace(/\bLinearSRGBColorSpace\s*,?/g, '')
                  .replace(/\bSRGBColorSpace\s*,?/g, '');

  const shims = `
	const LinearSRGBColorSpace = (typeof THREE.LinearSRGBColorSpace !== 'undefined') ? THREE.LinearSRGBColorSpace : 'srgb-linear';
	const SRGBColorSpace = (typeof THREE.SRGBColorSpace !== 'undefined') ? THREE.SRGBColorSpace : 'srgb';
	const ColorManagement = THREE.ColorManagement || {
		enabled: false,
		workingColorSpace: LinearSRGBColorSpace
	};
`;
  return "( function () {\n\tconst {\n" + cleaned + ",\n\t\tTrianglesDrawMode\n\t} = THREE;\n" + shims;
});

// Suporte a texturas no Three.js r128 (encoding vs colorSpace)
code = code.replace(/texture\.colorSpace = colorSpace;/g, `texture.colorSpace = colorSpace;
				if ( typeof THREE.sRGBEncoding !== 'undefined' ) {
					texture.encoding = ( colorSpace === 'srgb' || colorSpace === SRGBColorSpace ) ? THREE.sRGBEncoding : THREE.LinearEncoding;
				}`);

// Remove os imports de utils e injeta as funções locais
code = code.replace(/import\s*\{\s*toTrianglesDrawMode\s*\}\s*from\s*['"].*?['"];/, toTriFn);
code = code.replace(/import\s*\{\s*clone\s*\}\s*from\s*['"].*?['"];/, skelFns);

// Converte export default / export { GLTFLoader } para THREE.GLTFLoader e THREE.SkeletonUtils global
code = code.replace(/export\s*\{\s*GLTFLoader\s*\};?/, "\tTHREE.GLTFLoader = GLTFLoader;\n\tTHREE.SkeletonUtils = { clone, parallelTraverse };\n} )();");

fs.writeFileSync("apps/town-builder/vendor/GLTFLoader.js", code, "utf8");
console.log("✓ apps/town-builder/vendor/GLTFLoader.js gerado e retrocompatível com Three.js r128! Tamanho:", code.length);
