import React, { useState, useRef, useEffect } from 'react';

interface SecureTextInputProps {
  expectedText: string;
  onValidation: (result: { isValid: boolean; similarity: number; errors: string[] }) => void;
  placeholder?: string;
  className?: string;
}

export const SecureTextInput: React.FC<SecureTextInputProps> = ({
  expectedText,
  onValidation,
  placeholder = "Type the required text here...",
  className = ""
}) => {
  const [text, setText] = useState('');
  const [errors, setErrors] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const startTimeRef = useRef<number>(0);
  const keystrokesRef = useRef<number[]>([]);

  useEffect(() => {
    startTimeRef.current = Date.now();
    keystrokesRef.current = [];
  }, []);

  const calculateSimilarity = (str1: string, str2: string): number => {
    const len1 = str1.length;
    const len2 = str2.length;
    const maxLen = Math.max(len1, len2);
    
    if (maxLen === 0) return 100;
    
    // Simple Levenshtein distance
    const matrix = Array(len1 + 1).fill(null).map(() => Array(len2 + 1).fill(null));
    
    for (let i = 0; i <= len1; i++) matrix[i][0] = i;
    for (let j = 0; j <= len2; j++) matrix[0][j] = j;
    
    for (let i = 1; i <= len1; i++) {
      for (let j = 1; j <= len2; j++) {
        if (str1[i - 1] === str2[j - 1]) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j - 1] + 1
          );
        }
      }
    }
    
    const distance = matrix[len1][len2];
    return Math.round((1 - distance / maxLen) * 100);
  };

  const validateText = (inputText: string) => {
    const similarity = calculateSimilarity(inputText.trim(), expectedText.trim());
    const newErrors: string[] = [];

    // Check minimum length (at least 80% of expected)
    if (inputText.length < expectedText.length * 0.8) {
      newErrors.push('Text is too short. Please type the complete text.');
    }

    // Check similarity threshold
    if (similarity < 85) {
      newErrors.push(`Text accuracy is ${similarity}%. Please type more carefully.`);
    }

    const result = {
      isValid: newErrors.length === 0,
      similarity,
      errors: newErrors
    };

    setErrors(newErrors);
    onValidation(result);
    return result;
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const newErrors = [...errors, 'Copy-paste is not allowed. Please type the text manually.'];
    setErrors(newErrors);
    onValidation({
      isValid: false,
      similarity: 0,
      errors: newErrors
    });
    
    // Visual feedback
    if (textareaRef.current) {
      textareaRef.current.style.borderColor = '#ef4444';
      textareaRef.current.style.backgroundColor = '#fef2f2';
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.style.borderColor = '';
          textareaRef.current.style.backgroundColor = '';
        }
      }, 2000);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const newErrors = [...errors, 'Drag and drop is not allowed. Please type the text manually.'];
    setErrors(newErrors);
    onValidation({
      isValid: false,
      similarity: 0,
      errors: newErrors
    });

    // Visual feedback
    if (textareaRef.current) {
      textareaRef.current.style.borderColor = '#ef4444';
      textareaRef.current.style.backgroundColor = '#fef2f2';
      setTimeout(() => {
        if (textareaRef.current) {
          textareaRef.current.style.borderColor = '';
          textareaRef.current.style.backgroundColor = '';
        }
      }, 2000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const now = Date.now();
    keystrokesRef.current.push(now);

    // Prevent common shortcuts that could be used for pasting
    if (e.ctrlKey || e.metaKey) {
      const key = e.key.toLowerCase();
      if (['v', 'a', 'c', 'x', 'z', 'y'].includes(key)) {
        if (key === 'v') {
          e.preventDefault();
          const newErrors = [...errors, 'Keyboard shortcuts are disabled. Please type manually.'];
          setErrors(newErrors);
          onValidation({
            isValid: false,
            similarity: 0,
            errors: newErrors
          });
        } else if (['a', 'c', 'x'].includes(key)) {
          e.preventDefault();
          const newErrors = [...errors, 'Text selection and copying are disabled.'];
          setErrors(newErrors);
        }
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newText = e.target.value;
    setText(newText);
    
    // Clear paste-related errors when user starts typing normally
    const filteredErrors = errors.filter(error => 
      !error.includes('Copy-paste') && 
      !error.includes('Drag and drop') && 
      !error.includes('shortcuts')
    );
    setErrors(filteredErrors);
    
    validateText(newText);
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    // Disable right-click context menu to prevent paste
    e.preventDefault();
    const newErrors = [...errors, 'Right-click menu is disabled. Please type manually.'];
    setErrors(newErrors);
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleChange}
          onPaste={handlePaste}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onKeyDown={handleKeyDown}
          onContextMenu={handleContextMenu}
          placeholder={placeholder}
          rows={6}
          className={`w-full p-4 border border-gray-300 rounded-lg resize-none focus:ring-2 focus:ring-chess-green focus:border-transparent ${className}`}
          style={{
            fontFamily: 'monospace',
            fontSize: '14px',
            lineHeight: '1.5'
          }}
        />
        
        {/* Character count */}
        <div className="absolute bottom-2 right-2 text-xs text-gray-500 bg-white px-1 rounded">
          {text.length} / {expectedText.length}
        </div>
      </div>

      {/* Error display */}
      {errors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center space-x-2 text-red-800 text-sm font-medium mb-2">
            <span>⚠️</span>
            <span>Validation Errors:</span>
          </div>
          <ul className="space-y-1">
            {errors.map((error, index) => (
              <li key={index} className="text-red-700 text-sm">• {error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Similarity indicator */}
      {text.length > 0 && (
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-gray-700">Accuracy:</span>
            <span className={`text-sm font-bold ${
              calculateSimilarity(text.trim(), expectedText.trim()) >= 85 
                ? 'text-green-600' 
                : 'text-red-600'
            }`}>
              {calculateSimilarity(text.trim(), expectedText.trim())}%
            </span>
          </div>
          <div className="mt-2 bg-gray-200 rounded-full h-2">
            <div 
              className={`h-2 rounded-full transition-all duration-300 ${
                calculateSimilarity(text.trim(), expectedText.trim()) >= 85 
                  ? 'bg-green-500' 
                  : 'bg-red-500'
              }`}
              style={{ 
                width: `${Math.min(100, calculateSimilarity(text.trim(), expectedText.trim()))}%` 
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
