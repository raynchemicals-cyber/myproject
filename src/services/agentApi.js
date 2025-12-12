// src/services/agentApi.js

import axios from 'axios';

// Assuming your FastAPI backend is running locally on port 8000
const API_BASE_URL = 'http://localhost:8000/api/v1/agent';

export const queryAgent = async (prompt) => {
    // Determine which API endpoint to use based on the need for context/history
    const endpoint = '/query'; 

    try {
        const response = await axios.post(`${API_BASE_URL}${endpoint}`, {
            // 🎯 FIX: Changed 'prompt' to 'query' to match the Pydantic model 'AgentQuery'
            query: prompt, 
            verbose: false, // Added 'verbose' with default value to match the Pydantic schema
            // You would likely add history here if your agent was stateful:
            // history: chatHistory 
        });

        // The API is expected to return a JSON object with 'answer', 'tools_used', etc.
        if (response.data && response.data.answer) {
            return response.data;
        } else {
            // Handle unexpected response format from the server
            throw new Error('Received unexpected response format from the agent.');
        }

    } catch (error) {
        let message = 'An unknown error occurred.';

        if (axios.isAxiosError(error)) {
            // Axios error: connection issues, timeout, or specific HTTP status error
            if (error.response) {
                // Server responded with an error status (4xx, 5xx)
                // We attempt to extract 'detail' from FastAPI's error body
                if (error.response.data && error.response.data.detail) {
                    // Check if 'detail' is an array (Pydantic validation error) or a string (HTTPException)
                    if (Array.isArray(error.response.data.detail)) {
                        // Pydantic validation error (422) detail is a list of errors
                        const firstError = error.response.data.detail[0];
                        message = `Validation Error: Field '${firstError.loc[1]}' ${firstError.msg}`;
                    } else {
                        // Standard HTTPException detail is a string
                        message = error.response.data.detail; 
                    }
                } else {
                    // Fallback for non-standard structured error bodies
                    message = `Server error (${error.response.status}): ${JSON.stringify(error.response.data)}`;
                }
            } else if (error.request) {
                // Request was made but no response (server down or unreachable)
                message = 'Could not connect to the AgriAgent service (server may be offline).';
            } else {
                // Something else happened in setting up the request
                message = error.message;
            }
        } else {
            // General JavaScript error 
            message = error.message;
        }

        // --- THE ERROR HANDING FOR FRONTEND ---
        const structuredError = new Error(message); 
        structuredError.answer = `Error: ${message}`;
        
        throw structuredError;
    }
};