import { useMutation } from "@tanstack/react-query";
import { orpc } from "#/lib/orpc-client";
import { insertToLocalStorage } from "#/features/material-editor/store/recent-paths.storage";
import { useMafStore } from "#/features/material-editor/store/material-editor.store";

export const useLoadRootPathMutation = () => {
	return useMutation(
		orpc.material.load.mutationOptions({
			onSuccess: (ctx) => {
				insertToLocalStorage({
					rootPath: ctx.rootPath,
					shopName: ctx.shopName,
				});

				useMafStore.setState((state) => {
					state.serverResInfo = ctx;
					state.rootPath = ctx.rootPath;
					state.shopName = ctx.shopName;
				});
			},
		}),
	);
};
