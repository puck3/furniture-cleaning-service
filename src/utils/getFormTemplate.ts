import Service from "@/types/Service";
import FieldsGroup from "@/types/FieldsGroup";

const getFormTemplate = (services: Service[]) => {
  const personalFields: FieldsGroup = {
    fields: [
      { name: "name", label: "Имя", required: true, type: "text" },
      {
        name: "phone",
        label: "Номер телефона",
        required: true,
        type: "tel",
      },
      { name: "address", label: "Адрес", required: true, type: "text" },
      {
        name: "comment",
        label: "Комментарий к заявке",
        required: false,
        type: "text",
      },
      {
        name: "policy",
        label: "Согласие на обработку персональных данных",
        required: true,
        type: "policy",
      },
    ],
  };

  const servicesFields: FieldsGroup[] = services.map((service, serviceIndex) => {
    return {
      title: service.title,
      fields: [
        ...service.formFields.map(({ label, type, extraPrice }, fieldIndex) => {
          return {
            name: `service_${serviceIndex}_field_${fieldIndex}`,
            label: label,
            required: false,
            type: type,
            extraPrice: extraPrice,
          };
        }),
        {
          name: `service_${serviceIndex}_extra_deodor`,
          label: "Удаление запахов",
          required: false,
          type: "checkbox" as const,
          extraPrice: "от 500р",
        },
      ],
    };
  });

  return [personalFields, ...servicesFields];
};

export default getFormTemplate;