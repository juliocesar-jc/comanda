"use client";
import { Trash2 } from "lucide-react";
import { type FormEvent, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { toast } from "@/components/ui/toast";
import { Tooltip } from "@/components/ui/tooltip";
import { deleteAddress, saveAddress } from "@/server/actions/store";

type Saved = { id: string; label: string; street: string; complement: string };

export function Addresses({ list }: { list: Saved[] }) {
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? "");
    start(async () => {
      const result = await saveAddress({ label: value("label"), street: value("street"), complement: value("complement") });
      if (result.ok) {
        form.reset();
        setErrors({});
        toast("Endereço salvo");
      } else {
        setErrors(result.fields ?? {});
        toast(result.error, "bad");
      }
    });
  }

  const remove = (id: string) =>
    start(async () => {
      const result = await deleteAddress(id);
      toast(result.ok ? "Endereço excluído" : result.error, result.ok ? "good" : "bad");
    });

  return (
    <>
      {list.length === 0 ? (
        <p className="text-muted">Nenhum endereço salvo. Guarde um para pedir mais rápido.</p>
      ) : (
        <ul className="grid gap-2">
          {list.map((item) => (
            <li key={item.id} className="flex items-center gap-3 rounded-card border border-line bg-surface py-2 pr-2 pl-4">
              <span className="min-w-0 flex-1 break-words">
                <span className="block font-semibold">{item.label}</span>
                <span className="block text-sm text-muted">{item.street}{item.complement && `, ${item.complement}`}</span>
              </span>
              <Tooltip text="Excluir">
                <Button variant="danger" size="icon" aria-label={`Excluir endereço ${item.label}`} disabled={pending} onClick={() => remove(item.id)}>
                  <Trash2 aria-hidden className="size-5" />
                </Button>
              </Tooltip>
            </li>
          ))}
        </ul>
      )}
      <form method="post" onSubmit={submit} className="mt-6 grid gap-4">
        <h3 className="text-lg font-bold">Novo endereço</h3>
        <Field label="Nome" name="label" placeholder="Casa, trabalho" required maxLength={40} error={errors.label} />
        <Field label="Rua e número" name="street" autoComplete="street-address" required minLength={5} maxLength={200} error={errors.street} />
        <Field label="Complemento" name="complement" hint="Opcional" maxLength={100} error={errors.complement} />
        <Button type="submit" variant="outline" loading={pending}>Salvar endereço</Button>
      </form>
    </>
  );
}
