type CardProps = {
  title: string;
  description: string;
  buttonText?: string;
};

export default function Card({ title, description, buttonText }: CardProps) {
  return (
    <div className="p-6 bg-white border border-gray-200 rounded-xl shadow-sm flex flex-col justify-between">
      <div>
        <div className="h-32 bg-gray-100 rounded-lg mb-4 flex items-center justify-center text-gray-400">
          Image Placeholder
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-600 mb-4">{description}</p>
      </div>
      {buttonText && (
        <button className="self-start px-4 py-2 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50">
          {buttonText}
        </button>
      )}
    </div>
  );
}