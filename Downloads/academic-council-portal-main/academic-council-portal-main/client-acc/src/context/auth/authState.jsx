import { useState } from "react";
import AuthContext from "./authContext";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

// ─── DEV LOGIN BYPASS ─────────────────────────────────────────────────────────
// Set DEV_BYPASS to true to skip backend auth entirely.
// Change DEV_ROLE to "STUDENT" or "SUPER_ADMIN" to test different access levels.
const DEV_BYPASS = false;
const DEV_ROLE   = "STUDENT"; // "STUDENT" | "SUPER_ADMIN"


const DEV_USERS = {
    STUDENT: {
        id: "dev-student-001",
        displayName: "Dev Student",
        email: "student@dev.local",
        role: "STUDENT",
    },
    SUPER_ADMIN: {
        id: "dev-admin-001",
        displayName: "Dev Admin",
        email: "admin@dev.local",
        role: "SUPER_ADMIN",
    },
};
// ─────────────────────────────────────────────────────────────────────────────

const AuthState = ({ children }) => {
    const [user, setUser] = useState(DEV_BYPASS ? DEV_USERS[DEV_ROLE] : null);
    const [loading, setLoading] = useState(!DEV_BYPASS); // skip loading spinner in bypass mode
    const navigate = useNavigate();

    useEffect(() => {
        // Skip backend auth check when dev bypass is active
        if (DEV_BYPASS) return;

        const fetchMe = async () => {
            try {
                const response = await fetch(
                    `${import.meta.env.VITE_API_URL}/api/v1/getuser/me`,
                    { credentials: "include" }
                );

                if (response.ok) {
                    const data = await response.json();
                    setUser(data.data);
                    console.log(data.data)
                }
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        fetchMe();
    }, []);


    const login = async (email, password) => {
        setLoading(true);
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/v1/auth/login`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email, password }),
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (response.ok) {
                setUser(data.data);
                console.table(data.data)
                toast.success("logged In")
            } else {
                toast.error("Unable to login, Please try again later.")
                throw new Error(data.message);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };


    const register = async (displayName, email, password, confirmPassword, otp) => {
        setLoading(true);
        try {
            const response = await fetch(
                `${import.meta.env.VITE_API_URL}/api/v1/auth/register`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ displayName, email, password, confirmPassword, otp }),
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message);
            }else{
                toast.success("registered successfully, please login now.")
            }
            
            navigate('/login')
        } catch (err) {
            toast.error("unable to register, check your credentials or please try again later.")
            console.error(err.message);
        } finally {
            setLoading(false);
        }
    };



    const logout = async () => {
        setLoading(true);
        try {
            await fetch(
                `${import.meta.env.VITE_API_URL}/api/v1/auth/logout`,
                { withCredentials: true }
            );
            setUser(null);
            toast.success("user logged out.")
        } catch (err) {
            toast.error("Unable to logout, Please try again later.")
            console.error(err);
        } finally {
            setLoading(false);
        }
    };


    const values = {
        user,
        login,
        logout,
        register,
        loading,
        isAuthenticated: !!user
    }

    return (
        <AuthContext.Provider value={values}>
            {children}
        </AuthContext.Provider>
    )
}

export default AuthState;
