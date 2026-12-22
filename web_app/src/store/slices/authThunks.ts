import { createAsyncThunk } from '@reduxjs/toolkit'
import { trackEvent } from '../../lib/analytics'
import { campaignEventProperties, storedCampaign } from '../../lib/campaign'
import { markBusinessNamePending } from '../../lib/onboardingTour'
import api from '../../services/api'
import { saveAuthState } from './authPersistence'

export const sendCode = createAsyncThunk(
  'auth/sendCode',
  async ({ email }: { email: string }, { rejectWithValue }) => {
    const response = await api.sendCode(email)
    if (response.error) return rejectWithValue(response.error)
    return { email }
  }
)

export const verifyCode = createAsyncThunk(
  'auth/verifyCode',
  async (
    { email, code }: { email: string; code: string },
    { rejectWithValue }
  ) => {
    // Only used by the API if this sign-in creates a new business.
    const response = await api.verifyCode(email, code, storedCampaign())
    if (response.error || !response.data) {
      return rejectWithValue(response.error || 'Error')
    }
    api.setToken(response.data.token)
    saveAuthState(response.data.user, response.data.tenant)
    if (response.data.newTenant) {
      trackEvent('Completed Signup', campaignEventProperties())
      // Signup could only name it after the email; the admin asks for the
      // real name before anything else (BusinessNameDialog).
      markBusinessNamePending(response.data.tenant?.id)
    }
    return { user: response.data.user, tenant: response.data.tenant }
  }
)

export const logout = createAsyncThunk('auth/logout', () => {
  api.setToken(null)
  saveAuthState(null, null)
  return null
})

export const refreshCurrentUser = createAsyncThunk(
  'auth/refreshCurrentUser',
  async (_, { rejectWithValue }) => {
    const response = await api.getCurrentUser()
    if (response.error || !response.data) {
      return rejectWithValue(response.error || 'Error')
    }
    return response.data
  }
)
