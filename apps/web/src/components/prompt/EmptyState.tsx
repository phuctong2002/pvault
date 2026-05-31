import { Ti } from '@/lib/icons'

interface EmptyStateProps {
  query?: string
}

export function EmptyState({ query }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted">
        <Ti name="search-off" className="text-2xl text-muted-foreground" aria-hidden />
      </div>

      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">
          {query ? `Không tìm thấy kết quả cho "${query}"` : 'Chưa có prompt nào'}
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          {query
            ? 'Thử từ khoá khác hoặc xoá bộ lọc để xem tất cả prompt.'
            : 'Hãy quay lại sau khi admin đã thêm nội dung.'}
        </p>
      </div>
    </div>
  )
}
