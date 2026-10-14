import { Link } from "react-router-dom";

export default function SectionTitle({ children, seeAllTo }) {
  return (
    <div className="mb-4 flex items-end justify-between font-nova">
      <div>
        <h2 className="text-[22px] font-bold text-[#1B1B1B] leading-none">{children}</h2>
        <span className="block h-[3px] w-12 bg-[#F26A1B] mt-2 rounded-full" />
      </div>
      {seeAllTo && (
        <Link to={seeAllTo} className="text-[13px] font-semibold text-[#F26A1B]">
          See all
        </Link>
      )}
    </div>
  );
}
