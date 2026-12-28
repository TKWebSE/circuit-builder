import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export const $ = (id) => document.getElementById(id);
export function viewer(frameWidth = 12) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-6, 6, 5, -5, 0.1, 100);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const canvas = renderer.domElement,
    view = $("view");
  view.append(canvas);
  const controls = new OrbitControls(camera, canvas);
  controls.enablePan = false;
  controls.minZoom = 0.6;
  controls.maxZoom = 4;
  scene.add(new T.HemisphereLight(0xffffff, 0xadbbdd, 2));
  const light = new T.DirectionalLight(0xffffff, 2.2);
  light.position.set(3, 8, 5);
  scene.add(light);
  const draw = () => renderer.render(scene, camera);
  controls.addEventListener("change", draw);
  $("home").onclick = () => {
    camera.position.set(3, 10, 14);
    camera.zoom = 1;
    camera.updateProjectionMatrix();
    controls.update();
    draw();
  };
  $("home").click();
  new ResizeObserver(() => {
    const w = view.clientWidth,
      h = view.clientHeight,
      u = Math.min(w / frameWidth, h / 9);
    renderer.setSize(w, h, false);
    Object.assign(camera, {
      left: -w / u / 2,
      right: w / u / 2,
      top: h / u / 2,
      bottom: -h / u / 2,
    });
    camera.updateProjectionMatrix();
    draw();
  }).observe(view);
  function mesh(g, color, x, y, z, info) {
    const obj = new T.Mesh(g, new T.MeshStandardMaterial({ color }));
    obj.position.set(x, y, z);
    obj.userData.info = info;
    scene.add(obj);
    return obj;
  }
  const box = (w, h, d, color, x, y, z, info) =>
    mesh(
      new RoundedBoxGeometry(w, h, d, 3, Math.min(0.45, h / 3, w / 3, d / 3)),
      color,
      x,
      y,
      z,
      info,
    );
  const disc = (r, h, color, x, y, z, info) =>
    mesh(new T.CylinderGeometry(r, r, h, 48), color, x, y, z, info);
  let start;
  canvas.addEventListener(
    "pointerdown",
    (e) => (start = e.isPrimary ? e : null),
  );
  canvas.addEventListener("pointerup", (e) => {
    if (
      !start ||
      Math.hypot(e.clientX - start.clientX, e.clientY - start.clientY) > 6
    )
      return;
    const r = canvas.getBoundingClientRect(),
      ray = new T.Raycaster();
    ray.setFromCamera(
      {
        x: (2 * (e.clientX - r.left)) / r.width - 1,
        y: 1 - (2 * (e.clientY - r.top)) / r.height,
      },
      camera,
    );
    const hit = ray
      .intersectObjects(scene.children)
      .find((h) => h.object.userData.info);
    if (hit) $("detail").textContent = hit.object.userData.info;
  });
  return { box, disc, draw, scene };
}
