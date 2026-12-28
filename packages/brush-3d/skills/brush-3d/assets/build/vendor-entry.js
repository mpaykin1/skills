// Сборка библиотек для «3D-кисти»: только нужные части three.js + three-mesh-bvh + GLTFExporter.
// Лицензии: three.js MIT, three-mesh-bvh MIT (см. LICENSES.txt).
export {
  WebGLRenderer, Scene, PerspectiveCamera, OrthographicCamera, Color, Vector2, Vector3, Vector4, Matrix4, Matrix3, Quaternion, Euler,
  BufferGeometry, BufferAttribute, Float32BufferAttribute, Uint32BufferAttribute, Uint16BufferAttribute,
  Mesh, BatchedMesh, Points, Group, Object3D, Raycaster, Plane, Sphere, Box3, Ray,
  MeshStandardMaterial, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial, PointsMaterial, LineBasicMaterial, Line,
  HemisphereLight, DirectionalLight, PointLight, AmbientLight,
  WebGLRenderTarget, DataTexture, CanvasTexture, Clock, MathUtils,
  AdditiveBlending, NormalBlending, DoubleSide, FrontSide, BackSide, LinearFilter, HalfFloatType, UnsignedByteType, RGBAFormat, SRGBColorSpace, NoToneMapping, ACESFilmicToneMapping,
  DynamicDrawUsage, StaticDrawUsage, CatmullRomCurve3, TorusGeometry, PlaneGeometry, SphereGeometry, CircleGeometry, RingGeometry
} from 'three';
export { MeshBVH, acceleratedRaycast, computeBoundsTree, disposeBoundsTree, CONTAINED, INTERSECTED, NOT_INTERSECTED } from 'three-mesh-bvh';
export { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
export { mergeVertices, mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
