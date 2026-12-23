// src/components/DataTable.jsx
import EmptyState from './EmptyState';

// columns: [{ key, label, render?: (row) => node, align?: 'right' }]
export default function DataTable({ columns, rows, emptyMessage = 'No records found.', onRowClick }) {
  if (!rows || rows.length === 0) {
    return (
      <div className="bg-surface-card rounded-card shadow-card">
        <EmptyState message={emptyMessage} />
      </div>
    );
  }

  return (
    <div className="bg-surface-card rounded-card shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-[13.5px]">
          <thead>
            <tr className="border-b border-surface-bg">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`text-left font-semibold text-ink-500 px-5 py-3.5 whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''}`}
                >
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr
                key={row.id ?? i}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={`border-b border-surface-bg last:border-0 ${onRowClick ? 'cursor-pointer hover:bg-surface-bg/60' : ''} transition-colors`}
              >
                {columns.map((col) => (
                  <td key={col.key} className={`px-5 py-3.5 text-ink-900 whitespace-nowrap ${col.align === 'right' ? 'text-right' : ''}`}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
