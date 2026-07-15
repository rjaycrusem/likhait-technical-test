class Expense < ApplicationRecord
  belongs_to :category

  scope :recent_first, -> { order(date: :desc, created_at: :desc, id: :desc) }
end
