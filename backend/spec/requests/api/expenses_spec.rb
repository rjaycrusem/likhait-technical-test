require "rails_helper"

RSpec.describe "Api::Expenses", type: :request do
  let!(:food_category) { Category.create!(name: "Food") }
  let!(:transport_category) { Category.create!(name: "Transport") }

  describe "GET /api/expenses" do
    it "returns all expenses with category information" do
      create(:expense, category: food_category)
      create(:expense, category: transport_category)

      get "/api/expenses"

      expect(response).to have_http_status(:success)
      json = JSON.parse(response.body)
      expect(json.length).to eq(2)
    end

    it "orders expenses by date descending instead of creation time" do
      newest_expense_date = create(
        :expense,
        description: "Recent purchase",
        category: food_category,
        date: Date.current,
        created_at: 2.days.ago
      )
      recently_created_old_expense = create(
        :expense,
        description: "Old receipt",
        category: transport_category,
        date: Date.current - 2.days,
        created_at: Time.current
      )

      get "/api/expenses"

      returned_ids = response.parsed_body.pluck("id")
      expect(returned_ids).to eq([ newest_expense_date.id, recently_created_old_expense.id ])
    end

    it "uses creation time and id as deterministic same-date tie breakers" do
      expense_date = Date.current - 1.day
      tie_time = 1.hour.ago.change(usec: 0)
      oldest = create(:expense, category: food_category, date: expense_date, created_at: 3.hours.ago)
      newest_first = create(:expense, category: food_category, date: expense_date, created_at: tie_time)
      newest_second = create(:expense, category: food_category, date: expense_date, created_at: tie_time)

      get "/api/expenses"

      returned_ids = response.parsed_body.pluck("id")
      expect(returned_ids).to eq([ newest_second.id, newest_first.id, oldest.id ])
    end

    it "filters the selected month by expense date" do
      included = create(
        :expense,
        category: food_category,
        date: Date.new(2026, 6, 30),
        created_at: Time.zone.local(2026, 7, 1)
      )
      create(
        :expense,
        category: food_category,
        date: Date.new(2026, 7, 1),
        created_at: Time.zone.local(2026, 6, 30)
      )

      get "/api/expenses", params: { year: 2026, month: 6 }

      expect(response.parsed_body.pluck("id")).to eq([ included.id ])
    end
  end

  describe "POST /api/expenses" do
    context "with valid parameters" do
      let(:valid_params) do
        {
          expense: {
            description: "Team Lunch",
            amount: 150.50,
            category_id: food_category.id,
            date: Date.today
          }
        }
      end

      it "creates a new expense" do
        expect {
          post "/api/expenses", params: valid_params, as: :json
        }.to change(Expense, :count).by(1)

        expect(response).to have_http_status(:created)
        json = JSON.parse(response.body)
        expect(json["description"]).to eq("Team Lunch")
        expect(json["amount"]).to eq("150.5")
      end

      it "creates an expense with a past date" do
        expect {
          post "/api/expenses",
            params: valid_params.deep_merge(expense: { date: Date.current - 1.day }),
            as: :json
        }.to change(Expense, :count).by(1)

        expect(response).to have_http_status(:created)
      end

      it "rejects a manually posted future date" do
        expect {
          post "/api/expenses",
            params: valid_params.deep_merge(expense: { date: Date.current + 1.day }),
            as: :json
        }.not_to change(Expense, :count)

        expect(response).to have_http_status(:unprocessable_entity)
        expect(response.parsed_body["errors"]).to include("Date cannot be in the future")
      end
    end

    context "with invalid parameters" do
      it "with negative amounts" do
        invalid_params = {
          expense: {
            description: "Invalid expense",
            amount: -100.00,
            category_id: food_category.id,
            date: Date.today
          }
        }

        expect {
          post "/api/expenses", params: invalid_params, as: :json
        }.to change(Expense, :count).by(1)

        expect(response).to have_http_status(:created)
      end

      it "with empty descriptions" do
        invalid_params = {
          expense: {
            description: "",
            amount: 100.00,
            category_id: food_category.id,
            date: Date.today
          }
        }

        expect {
          post "/api/expenses", params: invalid_params, as: :json
        }.to change(Expense, :count).by(1)

        expect(response).to have_http_status(:created)
      end
    end
  end

  describe "PUT /api/expenses/:id" do
    it "rejects changing an existing expense to a future date" do
      expense = create(:expense, category: food_category, date: Date.current - 1.day)

      put "/api/expenses/#{expense.id}",
        params: { expense: { date: Date.current + 1.day } },
        as: :json

      expect(response).to have_http_status(:unprocessable_entity)
      expect(response.parsed_body["errors"]).to include("Date cannot be in the future")
      expect(expense.reload.date).to eq(Date.current - 1.day)
    end
  end
end
