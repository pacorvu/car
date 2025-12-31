import React from 'react';
import {
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Button,
  Checkbox,
  Text,
  Badge,
  Flex
} from '@chakra-ui/react';
import { ChevronDownIcon } from '@chakra-ui/icons';

const MultiSelect = ({ label, options, selectedValues, onChange }) => {
  // options: [{ label: 'Option 1', value: '1' }, ...]
  // selectedValues: ['1', '2']
  // onChange: (newValues) => void

  const handleToggle = (value) => {
    if (selectedValues.includes(value)) {
      onChange(selectedValues.filter(v => v !== value));
    } else {
      onChange([...selectedValues, value]);
    }
  };

  const selectedCount = selectedValues.length;

  return (
    <Menu closeOnSelect={false}>
      <MenuButton 
        as={Button} 
        rightIcon={<ChevronDownIcon />} 
        variant="outline" 
        bg="white" 
        fontWeight="normal"
        textAlign="left"
        w="100%"
        justifyContent="space-between"
      >
        <Flex align="center">
          <Text isTruncated maxW="150px">
            {selectedCount > 0 ? `${label} (${selectedCount})` : label}
          </Text>
        </Flex>
      </MenuButton>
      <MenuList maxH="300px" overflowY="auto">
        {options.map((opt) => (
          <MenuItem 
            key={opt.value} 
            onClick={(e) => {
              // Prevent menu closing on click if needed, though closeOnSelect={false} handles it
              handleToggle(opt.value);
            }}
          >
            <Checkbox 
              isChecked={selectedValues.includes(opt.value)}
              pointerEvents="none" // let the menu item handle click
              mr={2}
            />
            {opt.label}
          </MenuItem>
        ))}
      </MenuList>
    </Menu>
  );
};

export default MultiSelect;
