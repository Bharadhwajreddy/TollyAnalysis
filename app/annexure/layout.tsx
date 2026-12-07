import { AnnexureNav } from "@/components/annexure/annexure-nav";

export default function AnnexureLayout({ children }: LayoutProps<"/annexure">) {
  return (
    <div className="wrap pg">
      <div className="anx">
        <AnnexureNav />
        <div className="anx-body">{children}</div>
      </div>
    </div>
  );
}
