/**
 * Custom hook for managing expense form state and validation
 */

import { useState } from "react";
import { ExpenseFormData } from "../types";
import { formatDate } from "../utils/expenseUtils";

interface UseExpenseFormProps {
  initialData?: Partial<ExpenseFormData>;
  onSubmit: (data: ExpenseFormData) => Promise<void>;
}

export function useExpenseForm({ initialData, onSubmit }: UseExpenseFormProps) {
  const initialFormData = (): ExpenseFormData => ({
    amount: initialData?.amount ?? "",
    description: initialData?.description ?? "",
    categoryId: initialData?.categoryId ?? "",
    date: initialData?.date ?? formatDate(new Date()),
  });

  const [formData, setFormData] = useState<ExpenseFormData>(initialFormData);

  const [errors, setErrors] = useState<Partial<ExpenseFormData>>({});
  const [submissionError, setSubmissionError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field: keyof ExpenseFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    setSubmissionError("");
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<ExpenseFormData> = {};

    if (!formData.amount || Number(formData.amount) <= 0) {
      newErrors.amount = "Amount must be greater than 0";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required";
    }

    if (!formData.categoryId) {
      newErrors.categoryId = "Category is required";
    }

    if (!formData.date) {
      newErrors.date = "Date is required";
    } else if (formData.date > formatDate(new Date())) {
      newErrors.date = "Expense date cannot be in the future.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setSubmissionError("");
    try {
      await onSubmit(formData);
      setFormData(initialFormData());
      setErrors({});
    } catch (error) {
      setSubmissionError(
        error instanceof Error ? error.message : "Failed to save expense.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData(initialFormData());
    setErrors({});
    setSubmissionError("");
  };

  return {
    formData,
    errors,
    submissionError,
    isSubmitting,
    handleChange,
    handleSubmit,
    resetForm,
  };
}
