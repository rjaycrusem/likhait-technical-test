class Api::CategoriesController < ApplicationController
  def index
    categories = Category.order(:name)
    render json: categories.map { |category| format_category(category) }
  end

  def create
    category = Category.new(category_params)

    if category.save
      render json: format_category(category), status: :created
    else
      render_validation_errors(category)
    end
  rescue ActiveRecord::RecordNotUnique
    category.errors.add(:name, :taken)
    render_validation_errors(category)
  end

  private

  def category_params
    params.require(:category).permit(:name)
  end

  def format_category(category)
    {
      id: category.id,
      name: category.name
    }
  end

  def render_validation_errors(category)
    render json: { errors: category.errors.full_messages }, status: :unprocessable_entity
  end
end
