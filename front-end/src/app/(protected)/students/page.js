import { Students } from "@/components";

export default function StudentsPage() {
  const initialData = {
    success: false,

    filters: {
      departments: [],
      years: [],
    },

    pagination: {
      totalRecords: 0,
      currentPage: 1,
      limit: 10,
      totalPages: 0,
      hasNextPage: false,
      hasPreviousPage: false,
    },

    data: [],
  };

  return <Students initialData={initialData} />;
}