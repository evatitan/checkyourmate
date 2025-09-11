import React, { useState } from 'react';
import { SecureTextInput } from './SecureTextInput';
import type { TypedParagraph } from '../types';

interface TypingChallengeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  paragraph: TypedParagraph;
  title?: string;
  description?: string;
}

export const TypingChallengeModal: React.FC<TypingChallengeModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  paragraph,
  title = "Reflection Required",
  description = "To change your settings, please type the following text exactly as shown. This helps ensure thoughtful decision-making."
}) => {
  const [validationResult, setValidationResult] = useState<{
    isValid: boolean;
    similarity: number;
    errors: string[];
  } | null>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleValidation = (result: { isValid: boolean; similarity: number; errors: string[] }) => {
    setValidationResult(result);
  };

  const handleSubmit = async () => {
    if (!validationResult?.isValid) return;

    setIsSubmitting(true);
    
    // Simulate processing time (in real usage, this would call the anti-circumvention manager)
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsSubmitting(false);
    onSuccess();
  };

  const handleCancel = () => {
    setValidationResult(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">{title}</h2>
            <button
              onClick={handleCancel}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>
          <p className="text-gray-600 mt-2">{description}</p>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Required text display */}
          <div className="bg-chess-green/5 border border-chess-green/20 rounded-lg p-4">
            <h3 className="font-semibold text-gray-900 mb-2">Please type this text exactly:</h3>
            <div className="bg-white border border-gray-200 rounded p-3 font-mono text-sm leading-relaxed">
              {paragraph.text}
            </div>
            <div className="mt-2 text-xs text-gray-500">
              Difficulty: {paragraph.difficultyLevel}/3 • Language: {paragraph.language || 'English'}
            </div>
          </div>

          {/* Secure input */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-2">Your typing:</h3>
            <SecureTextInput
              expectedText={paragraph.text}
              onValidation={handleValidation}
              placeholder="Start typing the text above..."
              className="focus:ring-chess-green focus:border-chess-green"
            />
          </div>

          {/* Security notice */}
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <div className="flex items-start space-x-2">
              <span className="text-amber-600 text-lg">🔐</span>
              <div className="text-sm text-amber-800">
                <div className="font-medium mb-1">Security Features Active:</div>
                <ul className="space-y-1 text-xs">
                  <li>• Copy-paste is disabled</li>
                  <li>• Drag & drop is disabled</li>
                  <li>• Keyboard shortcuts are blocked</li>
                  <li>• Right-click menu is disabled</li>
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 bg-gray-50 flex justify-between items-center">
          <div className="text-sm text-gray-600">
            {validationResult ? (
              validationResult.isValid ? (
                <span className="text-green-600 font-medium">✓ Ready to proceed</span>
              ) : (
                <span className="text-red-600 font-medium">
                  {validationResult.errors.length} error{validationResult.errors.length !== 1 ? 's' : ''} found
                </span>
              )
            ) : (
              'Start typing to see validation...'
            )}
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleCancel}
              className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-500"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={!validationResult?.isValid || isSubmitting}
              className={`px-6 py-2 rounded-md font-medium focus:outline-none focus:ring-2 focus:ring-chess-green ${
                validationResult?.isValid && !isSubmitting
                  ? 'bg-chess-green text-white hover:bg-chess-green/90'
                  : 'bg-gray-300 text-gray-500 cursor-not-allowed'
              }`}
            >
              {isSubmitting ? (
                <span className="flex items-center space-x-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span>Processing...</span>
                </span>
              ) : (
                'Confirm Change'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
