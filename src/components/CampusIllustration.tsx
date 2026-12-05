/**
 * 首頁右側中大正門工程線稿裝飾插圖（純視覺呈現，對螢幕閱讀器隱藏）
 */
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
