require "rails_helper"

RSpec.describe Expense, type: :model do
  describe "expense date validation" do
    it "accepts today's date" do
      expect(build(:expense, date: Date.current)).to be_valid
    end

    it "accepts a past date" do
      expect(build(:expense, date: Date.current - 1.day)).to be_valid
    end

    it "rejects a future date" do
      expense = build(:expense, date: Date.current + 1.day)

      expect(expense).not_to be_valid
      expect(expense.errors[:date]).to include("cannot be in the future")
    end
  end
end
