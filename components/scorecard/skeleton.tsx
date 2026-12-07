/** A loading page in the Scorecard shape: the dark band, a row of numbers and a couple of cards. */
export function PageSkeleton({ label }: { label: string }) {
  return (
    // At least a screen tall, so the footer never paints above the fold and then jumps away when the page arrives.
    <div className="wrap pg sk" aria-busy="true" aria-label={label} style={{ minHeight: "100dvh" }}>
      <div className="phead" style={{ minHeight: 210 }}>
        <div className="ph-main">
          <i className="skb" style={{ width: 140, height: 12, opacity: 0.4 }} />
          <i className="skb" style={{ width: "min(460px, 80%)", height: 46, marginTop: 14, opacity: 0.4 }} />
          <i className="skb" style={{ width: "min(380px, 70%)", height: 14, marginTop: 16, opacity: 0.3 }} />
        </div>
      </div>
      <div className="card sec" style={{ height: 110 }} />
      <div className="card sec" style={{ height: 260 }} />
    </div>
  );
}
