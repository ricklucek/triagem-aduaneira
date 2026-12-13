import React from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  available,
  defaults,
  visiblePanels,
} from "@/components/dashboard/preferences";
import PanelSettings from "@/components/dashboard/panel-settings";

afterEach(cleanup);

describe("Indicadores da visão geral", () => {
  it("desconsidera seções indisponíveis e preferências antigas", () => {
    expect(visiblePanels("comercial", "services.totalScopes")).toEqual([
      "totalScopes",
    ]);
    expect(visiblePanels("operacao", "services.invalid")).toEqual(
      defaults.operacao,
    );
    expect(
      visiblePanels("credenciamento", "totalEnabledServices.clients"),
    ).toEqual(["clients"]);
    expect(available.admin).toContain("services");
  });

  it("mantém ao menos uma seção e permite restaurar o padrão do perfil", () => {
    const save = vi.fn(() => true);
    render(
      <PanelSettings role="operacao" selected={["created"]} onSave={save} />,
    );
    fireEvent.click(screen.getByText("Personalizar painel"));
    expect(screen.queryByText("Detalhes dos serviços")).toBeNull();
    fireEvent.click(screen.getByLabelText("Escopos criados por mim"));
    expect(
      screen.getByRole("button", { name: "Salvar" }).hasAttribute("disabled"),
    ).toBe(true);
    fireEvent.click(screen.getByText("Restaurar padrão"));
    fireEvent.click(screen.getByText("Salvar"));
    expect(save).toHaveBeenCalledWith(defaults.operacao);
  });

  it("cancela sem descartar a seleção anterior e permite salvar uma nova seleção", () => {
    const save = vi.fn(() => true);
    render(
      <PanelSettings
        role="credenciamento"
        selected={["clients"]}
        onSave={save}
      />,
    );
    fireEvent.click(screen.getByText("Personalizar painel"));
    fireEvent.click(
      screen.getByLabelText("Clientes ativos com escopo publicado"),
    );
    fireEvent.click(screen.getByText("Cancelar"));
    expect(save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText("Personalizar painel"));
    expect(
      (
        screen.getByLabelText(
          "Clientes ativos com escopo publicado",
        ) as HTMLInputElement
      ).checked,
    ).toBe(false);
    fireEvent.click(
      screen.getByLabelText("Clientes inativos com escopo publicado"),
    );
    fireEvent.click(screen.getByText("Salvar"));
    expect(save).toHaveBeenCalledWith(["clients", "inactiveClients"]);
  });
});
