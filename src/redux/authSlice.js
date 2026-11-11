import { createSlice } from "@reduxjs/toolkit"

//initial state : starting information of authentication

const initialState = {
  user: null, // details of the logged-in user
  isAuthenticated : false, // checks if user is logged-in or not
  loading: true,  //checking the login status 
};

const authSlice = createSlice(
  {
    name: "auth",
    initialState,
    reducers: {
      setUser: (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.loading = false;
      }, 
      // updating the status after the user's information
      clearUser : (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.loading = false;
      },
      setLoading : (state, action) => {
        state.loading = action.payload;
      },
    },
  }
);


export const {setUser, clearUser, setLoading} = authSlice.actions; //setUser- save the details of the user, clearUser - delete the details of the user
export default authSlice.reducer;