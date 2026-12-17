import StaffPage from "../staff-page";
import "./orders.css";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ baru?: string }>;
}) {
  return <StaffPage board create={(await searchParams).baru === "1"} />;
}
