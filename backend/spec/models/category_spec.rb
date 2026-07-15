require "rails_helper"

RSpec.describe Category, type: :model do
  describe "name normalization and validation" do
    it "strips surrounding whitespace before validation" do
      category = described_class.create!(name: "  Pet Care  ")

      expect(category.name).to eq("Pet Care")
    end

    it "requires a non-blank name" do
      category = described_class.new(name: "   ")

      expect(category).not_to be_valid
      expect(category.errors[:name]).to include("can't be blank")
    end

    it "limits names to 100 characters" do
      category = described_class.new(name: "a" * 101)

      expect(category).not_to be_valid
      expect(category.errors[:name]).to include("is too long (maximum is 100 characters)")
    end

    it "rejects duplicate names regardless of case" do
      described_class.create!(name: "Travel")
      category = described_class.new(name: "travel")

      expect(category).not_to be_valid
      expect(category.errors[:name]).to include("has already been taken")
    end
  end
end
