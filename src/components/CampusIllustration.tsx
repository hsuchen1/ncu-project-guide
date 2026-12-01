export default function CampusIllustration() {
  return (
    <div className="campus-art" aria-hidden="true">
      <i className="crosshair campus-cross" />
      <img
        className="campus-drawing"
        src={`${import.meta.env.BASE_URL}assets/ncu-gate.png?v=sketch`}
        width={1202}
        height={1308}
        alt=""
      />
    </div>
  );
}
