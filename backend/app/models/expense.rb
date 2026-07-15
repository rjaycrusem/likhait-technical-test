class Expense < ApplicationRecord
  belongs_to :category

  scope :recent_first, -> { order(date: :desc, created_at: :desc, id: :desc) }

  validates :date, presence: true
  validate :date_cannot_be_in_future

  private

  def date_cannot_be_in_future
    return if date.blank? || date <= Date.current

    errors.add(:date, "cannot be in the future")
  end
end
