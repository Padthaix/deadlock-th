import { createBrowserRouter } from "react-router";
import { Layout } from "./components/Layout";
import { HomePage } from "./pages/HomePage";
import { PatchListPage } from "./pages/PatchListPage";
import { PatchDetailPage } from "./pages/PatchDetailPage";
import { HeroListPage } from "./pages/HeroListPage";
import { HeroDetailPage } from "./pages/HeroDetailPage";
import { ManagePage } from "./pages/ManagePage";
import { PatchEditorPage } from "./pages/PatchEditorPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { RequireAdmin } from "./components/RequireAdmin";

/** Client-side routing ด้วย React Router v7 */
export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    errorElement: <NotFoundPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: "patches", element: <PatchListPage /> },
      { path: "patches/:id", element: <PatchDetailPage /> },
      { path: "heroes", element: <HeroListPage /> },
      { path: "heroes/:id", element: <HeroDetailPage /> },
      // หน้าผู้ดูแล: ต้องใส่รหัสผู้ดูแลก่อน
      { path: "manage", element: <RequireAdmin><ManagePage /></RequireAdmin> },
      { path: "manage/patches/new", element: <RequireAdmin><PatchEditorPage /></RequireAdmin> },
      { path: "manage/patches/:id", element: <RequireAdmin><PatchEditorPage /></RequireAdmin> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
