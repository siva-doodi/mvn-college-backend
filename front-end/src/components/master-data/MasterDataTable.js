
"use client";

export default function MasterDataTable({
  columns,
  data,
  loading,
  search,
  onSearch,
  onEdit,
  onStatusChange,
}) {
  const filteredData = data.filter((item) =>
    columns.some((column) =>
      String(item[column.key] ?? "")
        .toLowerCase()
        .includes(search.toLowerCase())
    )
  );

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
      <div className="p-4 border-b border-gray-200">
        <input
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          placeholder="Search records..."
          className="w-full md:w-80 border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="px-5 py-3">#</th>

              {columns.map((column) => (
                <th key={column.key} className="px-5 py-3">
                  {column.label}
                </th>
              ))}

              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr>
                <td
                  colSpan={columns.length + 3}
                  className="px-5 py-10 text-center text-gray-500"
                >
                  Loading records...
                </td>
              </tr>
            ) : filteredData.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 3}
                  className="px-5 py-10 text-center text-gray-500"
                >
                  No records found
                </td>
              </tr>
            ) : (
              filteredData.map((item, index) => (
                <tr key={item.id} className="hover:bg-gray-50">
                  <td className="px-5 py-3 text-gray-500">
                    {index + 1}
                  </td>

                  {columns.map((column) => (
                    <td key={column.key} className="px-5 py-3">
                      {column.render
                        ? column.render(item)
                        : item[column.key] ?? "-"}
                    </td>
                  ))}

                  <td className="px-5 py-3">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        item.is_active
                          ? "bg-green-100 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {item.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>

                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onEdit(item)}
                        className="text-blue-600 hover:text-blue-800 font-medium"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() =>
                          onStatusChange(item)
                        }
                        className={`font-medium ${
                          item.is_active
                            ? "text-red-600"
                            : "text-green-600"
                        }`}
                      >
                        {item.is_active ? "Deactivate" : "Activate"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
