export default function CareerCube({ ambient = false }: { ambient?: boolean }) {
  return (
    <div className={ambient ? "ambient-cube" : "scene-cube"} aria-hidden="true">
      {["front", "back", "top", "bottom", "left", "right"].map(face =>
        <span className={`cube-face cube-${face}`} key={face} />
      )}
    </div>
  );
}
