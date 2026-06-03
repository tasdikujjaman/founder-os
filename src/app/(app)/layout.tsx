import Sidebar from '@/components/sidebar'

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className="flex-1 min-w-0 min-h-0 flex flex-col">{children}</main>
    </div>
  )
}
