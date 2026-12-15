import { act, render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ScrollToTop from "../../Components/ScrollToTop";

function renderRouter(){
    const page = <ScrollToTop/>;
    const router = createMemoryRouter([{ path: "*", element: page }], { initialEntries: ["/archive"] });
    render(<RouterProvider router={router}/>);
    return router;
}

describe("ScrollToTop", () => {
    const scrollTo = vi.fn();
    beforeEach(() => {
        scrollTo.mockClear();
        vi.stubGlobal("scrollTo", scrollTo);
    });

    it("starts a newly opened page at the top", async () => {
        const router = renderRouter();
        scrollTo.mockClear();

        await act(() => router.navigate("/project?title=B%C3%A1b%C3%A9l&from=Archive"));

        expect(scrollTo).toHaveBeenCalledWith(0, 0);
    });

    it("leaves going back alone, so the browser returns to where the visitor was", async () => {
        const router = renderRouter();
        await act(() => router.navigate("/project?title=Indigo"));
        scrollTo.mockClear();

        await act(() => router.navigate(-1));

        expect(scrollTo).not.toHaveBeenCalled();
    });

    it("leaves links to a section alone (the page scrolls to it)", async () => {
        const router = renderRouter();
        scrollTo.mockClear();

        await act(() => router.navigate("/#Portfolio"));

        expect(scrollTo).not.toHaveBeenCalled();
    });
});
