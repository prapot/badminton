import Navbar from "@/shared/components/Navbar";
import { PageContainer } from "@/shared/components/PageContainer";
import { HistoryDashboard } from "@/features/history/components/HistoryDashboard";

export default async function HistoryPage({ params }: { params: Promise<{ userId: string }> }) {
    // Next.js 15: Await params directly in Server Component
    const { userId } = await params;

    return (
        <div className="min-h-screen bg-[#0f1923] text-white">
            <Navbar />

            <PageContainer className="py-8">
                <HistoryDashboard userId={userId} />
            </PageContainer>
        </div>
    );
}
