import { useCurrentUser, useLogout } from "./api/auth";
import Login from "./Login";
import Loading from "./components/Loading";
import Console from "./console/Console";

/** Shows the login page until the server confirms a signed-in user. */
export default function App() {
  const me = useCurrentUser();
  const logout = useLogout();

  if (me.isPending) {
    return <Loading />;
  }
  if (!me.data) {
    return <Login serviceError={me.isError} />;
  }
  return <Console user={me.data} onSignOut={() => logout.mutate()} />;
}
