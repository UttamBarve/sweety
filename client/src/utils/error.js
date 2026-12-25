export const getErrorMessage = (
  error,
  fallback = "Something went wrong. Please try again."
) => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }

  if (error.code === "ECONNABORTED") {
    return "The request timed out. Please try again.";
  }

  if (error.request && !error.response) {
    return "Unable to connect to the server. Please try again.";
  }

  return fallback;
};