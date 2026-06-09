import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
  details?: any[];
}

class ApiClient {
  private client: AxiosInstance;
  private token: string | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
      const token = localStorage.getItem('accessToken');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    });

    // Response interceptor for error handling
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('accessToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }
        return Promise.reject(error);
      }
    );

    this.loadToken();
  }

  private loadToken() {
    this.token = localStorage.getItem('accessToken');
  }

  setToken(token: string) {
    this.token = token;
    localStorage.setItem('accessToken', token);
  }

  getToken() {
    return this.token;
  }

  // Auth endpoints
  async register(email: string, password: string, fullName: string) {
    const response = await this.client.post<ApiResponse<any>>('/api/auth/register', {
      email,
      password,
      fullName,
    });
    return response.data;
  }

  async login(email: string, password: string) {
    const response = await this.client.post<ApiResponse<any>>('/api/auth/login', {
      email,
      password,
    });
    return response.data;
  }

  async getMe() {
    const response = await this.client.get<ApiResponse<any>>('/api/auth/me');
    return response.data;
  }

  // Fare endpoints
  async submitFare(routeId: string, vehicleType: string, amountInr: number, notes?: string) {
    const response = await this.client.post<ApiResponse<any>>('/api/fares/submit', {
      routeId,
      vehicleType,
      amountInr,
      notes,
    });
    return response.data;
  }

  async getRouteAnalytics(routeId: string) {
    const response = await this.client.get<ApiResponse<any>>(`/api/fares/route/${routeId}`);
    return response.data;
  }

  async getUserSubmissions() {
    const response = await this.client.get<ApiResponse<any>>('/api/fares/my-submissions');
    return response.data;
  }

  // Recommendation endpoints
  async getRecommendation(routeId: string, vehicleType: string) {
    const response = await this.client.get<ApiResponse<any>>(
      `/api/recommendations/route/${routeId}?vehicleType=${vehicleType}`
    );
    return response.data;
  }

  async getPersonalizedRecommendations() {
    const response = await this.client.get<ApiResponse<any>>('/api/recommendations/personalized');
    return response.data;
  }
}

export const apiClient = new ApiClient();
