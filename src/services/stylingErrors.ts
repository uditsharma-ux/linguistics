import { AIServiceError } from '../types/ai';

/** User-facing copy for each failure class. Never includes keys or raw API text. */
export function userMessageFor(error: AIServiceError): string {
  switch (error.code) {
    case 'timeout':
      return 'Styling analysis taking longer than expected...';
    case 'authentication':
    case 'missing_api_key':
      return 'API key invalid—check environment';
    case 'rate_limit':
      return 'Too many requests, please wait...';
    case 'connection':
      return 'Could not reach the styling service. Check your connection.';
    case 'refusal':
      return 'The stylist declined this request.';
    case 'invalid_input':
      return error.message;
    case 'invalid_response':
      return 'The stylist’s reply could not be read. Please try again.';
    case 'api_error':
      return error.status !== undefined && error.status >= 500
        ? 'Service temporarily unavailable'
        : 'The styling service returned an error.';
    default:
      return 'Something went wrong while styling. Please try again.';
  }
}
