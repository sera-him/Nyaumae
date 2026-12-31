/**
 * Static authoring of the real original BedDrawer; no new GLB, animation, geometry or substituted proxy.
 * Only use on exact V15/V16 core residence.glb verified by the sole integrator.
 * The original Blender Mesh helper subtracts origin in its vertex payload, but the drawer mesh was built
 * with raw coords centered at 0 rather than the intended local origin. This restores its designed height.
 *
 * Source node original local position [0, .439, .238]; its actual drawer geometry POSITION y[-.537,-.341],
 * z[-.657,-.213]. Correcting +.439y, +.238z puts the drawer face at cabinet height.
 * A slight +.092z candidate opening leaves the paper notes visible and preserves existing 97 fixed rays.
 */
export function applyW4DExistingDrawerPose(root){
 const o=root.getObjectByName('BedDrawer');if(!o)throw Error('V15 BedDrawer missing');
 const eps=.000003;
 if(Math.abs(o.position.x)<eps&&Math.abs(o.position.y-.878)<eps&&Math.abs(o.position.z-.568)<eps)return o; // idempotent
 if(Math.abs(o.position.x)>eps||Math.abs(o.position.y-.439)>eps||Math.abs(o.position.z-.238)>eps)throw Error('V15 BedDrawer origin diverged; do not force replacement');
 o.position.y+=.439;o.position.z+=.238+.092;root.updateMatrixWorld(true);return o;
}

